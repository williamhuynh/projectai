import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { updateProject } from "@/lib/actions";
import ProjectForm from "@/components/ProjectForm";
import type { Project } from "@/lib/types";

export const metadata = { title: "Edit project" };

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!isInternal(profile)) redirect(`/projects/${id}`);

  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <ProjectForm action={updateProject.bind(null, id)} project={data as Project} />
    </div>
  );
}
