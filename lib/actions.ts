"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { ingestArtefact } from "@/lib/ai/ingest";
import type { SupabaseClient } from "@supabase/supabase-js";

async function logActivity(
  supabase: SupabaseClient,
  entry: {
    project_id: string;
    kind: string;
    summary: string;
    visibility?: "internal" | "client";
  }
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  await supabase.from("activity").insert({
    project_id: entry.project_id,
    actor: user?.id ?? null,
    kind: entry.kind,
    summary: entry.summary,
    visibility: entry.visibility ?? "internal",
  });
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "project"
  );
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ---------- Projects ----------

export async function createProject(formData: FormData) {
  const supabase = await createClient();
  const name = String(formData.get("name") ?? "").trim();
  const { data, error } = await supabase
    .from("projects")
    .insert({
      name,
      slug: `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`,
      client_name: String(formData.get("client_name") ?? ""),
      description: String(formData.get("description") ?? ""),
      status: String(formData.get("status") ?? "discovery"),
      health: String(formData.get("health") ?? "green"),
      phase: String(formData.get("phase") ?? ""),
      progress: Number(formData.get("progress") ?? 0),
      start_date: String(formData.get("start_date") || "") || null,
      target_end_date: String(formData.get("target_end_date") || "") || null,
      tags: String(formData.get("tags") ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await logActivity(supabase, {
    project_id: data.id,
    kind: "project_created",
    summary: `created project “${name}”`,
    visibility: "client",
  });
  revalidatePath("/projects");
  redirect(`/projects/${data.id}`);
}

export async function updateProject(projectId: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({
      name: String(formData.get("name") ?? ""),
      client_name: String(formData.get("client_name") ?? ""),
      description: String(formData.get("description") ?? ""),
      status: String(formData.get("status") ?? "discovery"),
      health: String(formData.get("health") ?? "green"),
      phase: String(formData.get("phase") ?? ""),
      progress: Number(formData.get("progress") ?? 0),
      start_date: String(formData.get("start_date") || "") || null,
      target_end_date: String(formData.get("target_end_date") || "") || null,
      tags: String(formData.get("tags") ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}`);
  redirect(`/projects/${projectId}`);
}

// ---------- Status reports ----------

export async function createReport(projectId: string, formData: FormData) {
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "");
  const published = formData.get("published") === "on";
  const { error } = await supabase.from("status_reports").insert({
    project_id: projectId,
    title,
    period: String(formData.get("period") ?? ""),
    rag: String(formData.get("rag") ?? "green"),
    summary: String(formData.get("summary") ?? ""),
    highlights: String(formData.get("highlights") ?? ""),
    risks: String(formData.get("risks") ?? ""),
    next_steps: String(formData.get("next_steps") ?? ""),
    published,
  });
  if (error) throw new Error(error.message);
  await logActivity(supabase, {
    project_id: projectId,
    kind: published ? "report_published" : "report_created",
    summary: published
      ? `published status report “${title}”`
      : `drafted status report “${title}”`,
    visibility: published ? "client" : "internal",
  });
  revalidatePath(`/projects/${projectId}/reports`);
  redirect(`/projects/${projectId}/reports`);
}

export async function setReportPublished(
  reportId: string,
  projectId: string,
  published: boolean
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("status_reports")
    .update({ published })
    .eq("id", reportId)
    .select("title")
    .single();
  if (error) throw new Error(error.message);
  if (published) {
    await logActivity(supabase, {
      project_id: projectId,
      kind: "report_published",
      summary: `published status report “${data?.title ?? ""}”`,
      visibility: "client",
    });
  }
  revalidatePath(`/projects/${projectId}/reports`);
}

// ---------- Artefacts ----------

export async function createArtefact(projectId: string, formData: FormData) {
  const supabase = await createClient();
  const file = formData.get("file") as File | null;

  let filePath: string | null = null;
  let fileName: string | null = null;

  if (file && file.size > 0) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    filePath = `${projectId}/${crypto.randomUUID()}-${safeName}`;
    fileName = file.name;
    const { error: uploadError } = await supabase.storage
      .from("artefacts")
      .upload(filePath, file, { contentType: file.type || undefined });
    if (uploadError) throw new Error(uploadError.message);
  }

  const externalUrl = String(formData.get("external_url") ?? "").trim();
  const title = String(formData.get("title") ?? "");
  const visibility = String(formData.get("visibility") ?? "internal") as
    | "internal"
    | "client";

  const { data, error } = await supabase
    .from("artefacts")
    .insert({
      project_id: projectId,
      title,
      description: String(formData.get("description") ?? ""),
      type: String(formData.get("type") ?? "other"),
      file_path: filePath,
      file_name: fileName,
      external_url: externalUrl || null,
      visibility,
      version: String(formData.get("version") ?? "v1"),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  await logActivity(supabase, {
    project_id: projectId,
    kind: "artefact_added",
    summary: `added artefact “${title}”`,
    visibility,
  });

  // AI ingestion of the uploaded file runs after the response is sent.
  if (filePath && data?.id) {
    const artefactId = data.id;
    after(() => ingestArtefact(artefactId));
  }

  revalidatePath(`/projects/${projectId}/artefacts`);
  redirect(`/projects/${projectId}/artefacts`);
}

export async function reingestArtefact(artefactId: string, projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin" && profile?.role !== "team") return;
  after(() => ingestArtefact(artefactId));
  revalidatePath(`/projects/${projectId}/artefacts`);
}

export async function deleteArtefact(artefactId: string, projectId: string) {
  const supabase = await createClient();
  const { data: artefact } = await supabase
    .from("artefacts")
    .select("file_path")
    .eq("id", artefactId)
    .single();
  const { error } = await supabase.from("artefacts").delete().eq("id", artefactId);
  if (error) throw new Error(error.message);
  if (artefact?.file_path) {
    await supabase.storage.from("artefacts").remove([artefact.file_path]);
  }
  revalidatePath(`/projects/${projectId}/artefacts`);
}

// ---------- Decisions ----------

export async function createDecision(projectId: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("decisions").insert({
    project_id: projectId,
    title: String(formData.get("title") ?? ""),
    decision: String(formData.get("decision") ?? ""),
    rationale: String(formData.get("rationale") ?? ""),
    alternatives: String(formData.get("alternatives") ?? ""),
    status: String(formData.get("status") ?? "accepted"),
    decided_on:
      String(formData.get("decided_on") || "") ||
      new Date().toISOString().slice(0, 10),
    visibility: String(formData.get("visibility") ?? "internal"),
  });
  if (error) throw new Error(error.message);
  await logActivity(supabase, {
    project_id: projectId,
    kind: "decision_logged",
    summary: `logged decision “${String(formData.get("title") ?? "")}”`,
    visibility: String(formData.get("visibility") ?? "internal") as
      | "internal"
      | "client",
  });
  revalidatePath(`/projects/${projectId}/decisions`);
  redirect(`/projects/${projectId}/decisions`);
}

// ---------- Knowledge ----------

export async function saveKnowledgeEntry(projectId: string, formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const values = {
    project_id: projectId,
    section: String(formData.get("section") ?? "other"),
    title: String(formData.get("title") ?? ""),
    content: String(formData.get("content") ?? ""),
    visibility: String(formData.get("visibility") ?? "internal"),
    updated_at: new Date().toISOString(),
  };
  const { error } = id
    ? await supabase.from("knowledge_entries").update(values).eq("id", id)
    : await supabase.from("knowledge_entries").insert(values);
  if (error) throw new Error(error.message);
  await logActivity(supabase, {
    project_id: projectId,
    kind: "knowledge_updated",
    summary: `${id ? "updated" : "added"} knowledge entry “${values.title}”`,
    visibility: values.visibility as "internal" | "client",
  });
  revalidatePath(`/projects/${projectId}/knowledge`);
  redirect(`/projects/${projectId}/knowledge`);
}

export async function deleteKnowledgeEntry(entryId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("knowledge_entries")
    .delete()
    .eq("id", entryId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}/knowledge`);
}

// ---------- Members ----------

export async function addMember(projectId: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("project_members").insert({
    project_id: projectId,
    user_id: String(formData.get("user_id") ?? ""),
    member_role: String(formData.get("member_role") ?? "member"),
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}`);
}

export async function removeMember(projectId: string, userId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}`);
}

// ---------- Milestones ----------

export async function createMilestone(projectId: string, formData: FormData) {
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const { error } = await supabase.from("milestones").insert({
    project_id: projectId,
    title,
    description: String(formData.get("description") ?? ""),
    due_date: String(formData.get("due_date") || "") || null,
    status: String(formData.get("status") ?? "upcoming"),
    visibility: String(formData.get("visibility") ?? "client"),
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}`);
}

export async function setMilestoneStatus(
  milestoneId: string,
  projectId: string,
  formData: FormData
) {
  const supabase = await createClient();
  const status = String(formData.get("status") ?? "upcoming");
  const { data, error } = await supabase
    .from("milestones")
    .update({ status })
    .eq("id", milestoneId)
    .select("title, visibility")
    .single();
  if (error) throw new Error(error.message);
  if (status === "done") {
    await logActivity(supabase, {
      project_id: projectId,
      kind: "milestone_done",
      summary: `completed milestone “${data?.title ?? ""}”`,
      visibility: (data?.visibility ?? "client") as "internal" | "client",
    });
  }
  revalidatePath(`/projects/${projectId}`);
}

export async function deleteMilestone(milestoneId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("milestones")
    .delete()
    .eq("id", milestoneId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}`);
}

// ---------- Risks ----------

export async function createRisk(projectId: string, formData: FormData) {
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "");
  const visibility = String(formData.get("visibility") ?? "internal") as
    | "internal"
    | "client";
  const { error } = await supabase.from("risks").insert({
    project_id: projectId,
    title,
    description: String(formData.get("description") ?? ""),
    severity: String(formData.get("severity") ?? "medium"),
    likelihood: String(formData.get("likelihood") ?? "medium"),
    status: String(formData.get("status") ?? "open"),
    owner: String(formData.get("owner") ?? ""),
    mitigation: String(formData.get("mitigation") ?? ""),
    visibility,
  });
  if (error) throw new Error(error.message);
  await logActivity(supabase, {
    project_id: projectId,
    kind: "risk_raised",
    summary: `raised risk “${title}”`,
    visibility,
  });
  revalidatePath(`/projects/${projectId}/risks`);
  redirect(`/projects/${projectId}/risks`);
}

export async function setRiskStatus(
  riskId: string,
  projectId: string,
  formData: FormData
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("risks")
    .update({
      status: String(formData.get("status") ?? "open"),
      updated_at: new Date().toISOString(),
    })
    .eq("id", riskId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}/risks`);
}

export async function deleteRisk(riskId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("risks").delete().eq("id", riskId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}/risks`);
}

// ---------- Conversations ----------

export async function deleteConversation(conversationId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId);
  if (error) throw new Error(error.message);
  revalidatePath("/chat");
}

// ---------- Profile ----------

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: String(formData.get("full_name") ?? ""),
      organisation: String(formData.get("organisation") ?? ""),
    })
    .eq("id", user.id);
  if (error) {
    redirect(`/settings?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}
