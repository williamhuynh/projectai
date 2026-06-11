import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export const maxDuration = 120;

const MODEL = "claude-opus-4-8";

const TOOLS: Anthropic.Tool[] = [
  {
    name: "list_projects",
    description:
      "List every project the current user can access, with status, health, progress, phase and dates. Call this first when the user asks about projects in general or you need a project's id.",
    input_schema: { type: "object" as const, properties: {}, additionalProperties: false },
  },
  {
    name: "get_project_details",
    description:
      "Get the full picture for one project: description, team, knowledge entries (use case, requirements, solution, architecture, lessons learned), recent status reports, decisions and artefact metadata. Call this when the user asks about a specific project.",
    input_schema: {
      type: "object" as const,
      properties: {
        project_id: { type: "string", description: "Project id from list_projects" },
      },
      required: ["project_id"],
    },
  },
  {
    name: "search_hub",
    description:
      "Full-text search across artefacts, decisions and knowledge entries on every project the user can access. Call this to find documents, prior solutions, architectures or decisions by topic — e.g. 'RAG', 'onboarding', 'escalation flow'. Optionally scope to one project.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: { type: "string", description: "Search keywords" },
        project_id: {
          type: "string",
          description: "Optional project id to scope the search",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_status_reports",
    description:
      "Get recent status reports for a project (newest first), including summary, highlights, risks and next steps.",
    input_schema: {
      type: "object" as const,
      properties: {
        project_id: { type: "string" },
        limit: { type: "number", description: "Max reports to return (default 5)" },
      },
      required: ["project_id"],
    },
  },
  {
    name: "read_artefact",
    description:
      "Read the AI-extracted text content of an uploaded artefact (document, deck, image). Use after search_hub or get_project_details returns an artefact whose contents you need — e.g. to answer detailed questions about a solution design or BRD. Returns nothing useful for link-only artefacts.",
    input_schema: {
      type: "object" as const,
      properties: {
        artefact_id: { type: "string", description: "Artefact id" },
      },
      required: ["artefact_id"],
    },
  },
];

async function runTool(
  supabase: SupabaseClient,
  name: string,
  input: Record<string, unknown>
): Promise<string> {
  if (name === "list_projects") {
    const { data, error } = await supabase
      .from("projects")
      .select(
        "id, name, client_name, status, health, progress, phase, start_date, target_end_date, tags, description"
      )
      .order("updated_at", { ascending: false });
    if (error) return `Error: ${error.message}`;
    return JSON.stringify(data ?? []);
  }

  if (name === "get_project_details") {
    const projectId = String(input.project_id ?? "");
    const [project, members, knowledge, reports, decisions, artefacts, milestones, risks] =
      await Promise.all([
        supabase.from("projects").select("*").eq("id", projectId).single(),
        supabase
          .from("project_members")
          .select("member_role, profiles(full_name, organisation)")
          .eq("project_id", projectId),
        supabase
          .from("knowledge_entries")
          .select("section, title, content, updated_at")
          .eq("project_id", projectId),
        supabase
          .from("status_reports")
          .select("title, period, rag, summary, highlights, risks, next_steps, created_at")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false })
          .limit(3),
        supabase
          .from("decisions")
          .select("title, decision, rationale, alternatives, status, decided_on")
          .eq("project_id", projectId)
          .order("decided_on", { ascending: false }),
        supabase
          .from("artefacts")
          .select("id, title, description, ai_summary, type, version, external_url, file_name, created_at")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false }),
        supabase
          .from("milestones")
          .select("title, description, due_date, status")
          .eq("project_id", projectId)
          .order("due_date"),
        supabase
          .from("risks")
          .select("title, description, severity, likelihood, status, owner, mitigation")
          .eq("project_id", projectId),
      ]);
    if (!project.data) return "Project not found or not accessible.";
    return JSON.stringify({
      project: project.data,
      team: members.data ?? [],
      knowledge: knowledge.data ?? [],
      recent_reports: reports.data ?? [],
      decisions: decisions.data ?? [],
      artefacts: artefacts.data ?? [],
      milestones: milestones.data ?? [],
      risks: risks.data ?? [],
    });
  }

  if (name === "read_artefact") {
    const { data } = await supabase
      .from("artefacts")
      .select("title, type, file_name, external_url, ai_summary, content_text")
      .eq("id", String(input.artefact_id ?? ""))
      .single();
    if (!data) return "Artefact not found or not accessible.";
    if (!data.content_text && !data.ai_summary) {
      return JSON.stringify({
        ...data,
        note: "No extracted content available — this is a link-only artefact or its file hasn't been processed.",
      });
    }
    return JSON.stringify({
      title: data.title,
      type: data.type,
      file_name: data.file_name,
      ai_summary: data.ai_summary,
      content_text: (data.content_text ?? "").slice(0, 30000),
    });
  }

  if (name === "search_hub") {
    const query = String(input.query ?? "");
    const projectId = input.project_id ? String(input.project_id) : null;

    let artefactsQuery = supabase
      .from("artefacts")
      .select("id, project_id, title, description, ai_summary, type, version, external_url, file_name")
      .textSearch("search", query, { type: "websearch" })
      .limit(10);
    let reportsQuery = supabase
      .from("status_reports")
      .select("project_id, title, period, rag, summary, created_at")
      .textSearch("search", query, { type: "websearch" })
      .limit(10);
    let decisionsQuery = supabase
      .from("decisions")
      .select("project_id, title, decision, rationale, status, decided_on")
      .textSearch("search", query, { type: "websearch" })
      .limit(10);
    let knowledgeQuery = supabase
      .from("knowledge_entries")
      .select("project_id, section, title, content")
      .textSearch("search", query, { type: "websearch" })
      .limit(10);
    if (projectId) {
      artefactsQuery = artefactsQuery.eq("project_id", projectId);
      reportsQuery = reportsQuery.eq("project_id", projectId);
      decisionsQuery = decisionsQuery.eq("project_id", projectId);
      knowledgeQuery = knowledgeQuery.eq("project_id", projectId);
    }

    const [artefacts, reports, decisions, knowledge] = await Promise.all([
      artefactsQuery,
      reportsQuery,
      decisionsQuery,
      knowledgeQuery,
    ]);
    return JSON.stringify({
      artefacts: artefacts.data ?? [],
      status_reports: reports.data ?? [],
      decisions: decisions.data ?? [],
      knowledge: knowledge.data ?? [],
    });
  }

  if (name === "get_status_reports") {
    const { data, error } = await supabase
      .from("status_reports")
      .select("title, period, rag, summary, highlights, risks, next_steps, created_at")
      .eq("project_id", String(input.project_id ?? ""))
      .order("created_at", { ascending: false })
      .limit(Number(input.limit ?? 5));
    if (error) return `Error: ${error.message}`;
    return JSON.stringify(data ?? []);
  }

  return `Unknown tool: ${name}`;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Unauthorised", { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, organisation")
    .eq("id", user.id)
    .single();

  const body = (await request.json()) as {
    messages: { role: "user" | "assistant"; content: string }[];
    projectId?: string | null;
    conversationId?: string | null;
  };

  if (!body.messages?.length) {
    return new Response("No messages", { status: 400 });
  }

  // Persist the conversation (RLS keeps it private to this user).
  let conversationId = body.conversationId ?? null;
  const lastUserMessage = body.messages[body.messages.length - 1];
  if (!conversationId) {
    const { data: conv } = await supabase
      .from("conversations")
      .insert({
        user_id: user.id,
        project_id: body.projectId ?? null,
        title: lastUserMessage.content.slice(0, 80),
      })
      .select("id")
      .single();
    conversationId = conv?.id ?? null;
  }
  if (conversationId) {
    await supabase.from("chat_messages").insert({
      conversation_id: conversationId,
      role: "user",
      content: lastUserMessage.content,
    });
  }

  const isInternal = profile?.role === "admin" || profile?.role === "team";

  const system = `You are the AI assistant inside "Delivery Hub", a project delivery workspace for AI/agentic delivery projects. You answer questions about projects, their status, artefacts, decisions, requirements, solutions and architectures by calling the provided tools, which only return data this user is permitted to see.

The user is ${profile?.full_name || "a user"} (${isInternal ? "internal team member" : `client user${profile?.organisation ? ` at ${profile.organisation}` : ""}`}).
${body.projectId ? `The user is currently looking at project id ${body.projectId} — scope answers to it unless they ask about something else.` : ""}
${isInternal ? "Internal users often want cross-project insight and reuse: prior solutions, architectures, decisions, risks and lessons learned from past projects. Use search_hub generously to surface them, and read_artefact when document contents would sharpen the answer." : "Client users should get clear, jargon-light answers about their own projects only."}

Ground every factual claim in tool results from this conversation — if the tools return nothing relevant, say so plainly rather than guessing. Answers are read on mobile: lead with the answer, keep it tight, use short paragraphs or simple markdown (bold, dash lists) — never tables. When you reference a document, decision or report, name it so the user can find it in the hub.`;

  const anthropic = new Anthropic();
  const messages: Anthropic.MessageParam[] = body.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const encoder = new TextEncoder();
  let assistantText = "";

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        // Manual agentic loop: stream text, execute tools, repeat until done.
        for (let turn = 0; turn < 8; turn++) {
          const messageStream = anthropic.messages.stream({
            model: MODEL,
            max_tokens: 8192,
            thinking: { type: "adaptive" },
            system,
            tools: TOOLS,
            messages,
          });

          messageStream.on("text", (delta) => {
            assistantText += delta;
            controller.enqueue(encoder.encode(delta));
          });

          const final = await messageStream.finalMessage();

          if (final.stop_reason === "pause_turn") {
            messages.push({ role: "assistant", content: final.content });
            continue;
          }

          if (final.stop_reason !== "tool_use") break;

          messages.push({ role: "assistant", content: final.content });

          const toolUses = final.content.filter(
            (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
          );
          const results: Anthropic.ToolResultBlockParam[] = [];
          for (const toolUse of toolUses) {
            const result = await runTool(
              supabase,
              toolUse.name,
              (toolUse.input ?? {}) as Record<string, unknown>
            );
            results.push({
              type: "tool_result",
              tool_use_id: toolUse.id,
              content: result,
            });
          }
          messages.push({ role: "user", content: results });
        }
      } catch (error) {
        const message =
          error instanceof Anthropic.APIError
            ? `\n\nSorry — the AI service returned an error (${error.status}). Please try again.`
            : "\n\nSorry — something went wrong answering that. Please try again.";
        assistantText += message;
        controller.enqueue(encoder.encode(message));
      }

      if (conversationId && assistantText.trim()) {
        await supabase.from("chat_messages").insert({
          conversation_id: conversationId,
          role: "assistant",
          content: assistantText,
        });
        await supabase
          .from("conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", conversationId);
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Conversation-Id": conversationId ?? "",
    },
  });
}
