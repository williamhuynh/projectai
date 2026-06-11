import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const REPORT_SCHEMA = {
  type: "object" as const,
  properties: {
    title: { type: "string", description: "e.g. “Weekly status — w/c 9 June”" },
    period: { type: "string", description: "e.g. “9–13 June 2026”" },
    rag: { type: "string", enum: ["green", "amber", "red"] },
    summary: {
      type: "string",
      description: "One tight paragraph: where the project is and the single most important thing to know.",
    },
    highlights: {
      type: "string",
      description: "Dash-list of concrete progress, one item per line starting with '- '.",
    },
    risks: {
      type: "string",
      description: "Dash-list of open risks with mitigations, one per line starting with '- '. Draw from the risk register.",
    },
    next_steps: {
      type: "string",
      description: "Dash-list of what happens next period, one per line starting with '- '.",
    },
  },
  required: ["title", "period", "rag", "summary", "highlights", "risks", "next_steps"],
  additionalProperties: false,
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin" && profile?.role !== "team") {
    return NextResponse.json({ error: "Internal users only" }, { status: 403 });
  }

  const { projectId } = (await request.json()) as { projectId: string };
  if (!projectId) {
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  }

  // Gather everything the draft should reflect (RLS-scoped, though the caller
  // is internal so they see it all anyway).
  const [project, lastReports, milestones, risks, decisions, artefacts, activity] =
    await Promise.all([
      supabase.from("projects").select("*").eq("id", projectId).single(),
      supabase
        .from("status_reports")
        .select("title, period, rag, summary, highlights, risks, next_steps, created_at")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(2),
      supabase
        .from("milestones")
        .select("title, due_date, status")
        .eq("project_id", projectId)
        .order("due_date"),
      supabase
        .from("risks")
        .select("title, description, severity, likelihood, status, mitigation, owner")
        .eq("project_id", projectId)
        .neq("status", "closed"),
      supabase
        .from("decisions")
        .select("title, decision, decided_on")
        .eq("project_id", projectId)
        .order("decided_on", { ascending: false })
        .limit(5),
      supabase
        .from("artefacts")
        .select("title, type, created_at")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("activity")
        .select("kind, summary, created_at")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  if (!project.data) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const context = {
    today: new Date().toISOString().slice(0, 10),
    project: project.data,
    previous_reports: lastReports.data ?? [],
    milestones: milestones.data ?? [],
    open_risks: risks.data ?? [],
    recent_decisions: decisions.data ?? [],
    recent_artefacts: artefacts.data ?? [],
    recent_activity: activity.data ?? [],
  };

  try {
    const anthropic = new Anthropic();
    const response = await anthropic.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 4096,
      system:
        "You draft client-facing status reports for delivery projects. Write in clear, confident, jargon-light British English. Be specific — pull real names, numbers and dates from the data. Never invent progress that isn't evidenced; if the data is thin, keep the draft short rather than padding it. The RAG should follow from the open risks and milestone slippage, not optimism.",
      messages: [
        {
          role: "user",
          content: `Draft the next status report for this project based on the data below. Continue the cadence and tone of the previous reports where they exist.\n\n${JSON.stringify(context)}`,
        },
      ],
      output_config: { format: { type: "json_schema", schema: REPORT_SCHEMA } },
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "The model declined this request." }, { status: 502 });
    }
    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      return NextResponse.json({ error: "No draft produced" }, { status: 502 });
    }
    return NextResponse.json(JSON.parse(text.text));
  } catch (error) {
    console.error("draft-report failed", error);
    return NextResponse.json(
      { error: "Drafting failed — check the ANTHROPIC_API_KEY and try again." },
      { status: 502 }
    );
  }
}
