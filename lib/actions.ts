"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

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
  const { error } = await supabase.from("status_reports").insert({
    project_id: projectId,
    title: String(formData.get("title") ?? ""),
    period: String(formData.get("period") ?? ""),
    rag: String(formData.get("rag") ?? "green"),
    summary: String(formData.get("summary") ?? ""),
    highlights: String(formData.get("highlights") ?? ""),
    risks: String(formData.get("risks") ?? ""),
    next_steps: String(formData.get("next_steps") ?? ""),
    published: formData.get("published") === "on",
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}/reports`);
  redirect(`/projects/${projectId}/reports`);
}

export async function setReportPublished(
  reportId: string,
  projectId: string,
  published: boolean
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("status_reports")
    .update({ published })
    .eq("id", reportId);
  if (error) throw new Error(error.message);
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

  const { error } = await supabase.from("artefacts").insert({
    project_id: projectId,
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    type: String(formData.get("type") ?? "other"),
    file_path: filePath,
    file_name: fileName,
    external_url: externalUrl || null,
    visibility: String(formData.get("visibility") ?? "internal"),
    version: String(formData.get("version") ?? "v1"),
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}/artefacts`);
  redirect(`/projects/${projectId}/artefacts`);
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
