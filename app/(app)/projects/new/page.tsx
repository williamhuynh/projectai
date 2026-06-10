import { redirect } from "next/navigation";
import { createProject } from "@/lib/actions";
import { getProfile, isInternal } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import ProjectForm from "@/components/ProjectForm";

export const metadata = { title: "New project" };

export default async function NewProjectPage() {
  const profile = await getProfile();
  if (!isInternal(profile)) redirect("/projects");

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="New project" subtitle="Set up a new delivery project." />
      <ProjectForm action={createProject} />
    </div>
  );
}
