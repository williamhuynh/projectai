import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { ProgressBar, RagBadge, StatusBadge } from "@/components/ui";
import ProjectTabs from "@/components/ProjectTabs";
import { formatDate } from "@/lib/labels";
import type { Project } from "@/lib/types";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();
  if (!data) notFound();
  const project = data as Project;

  return (
    <>
      <div className="mb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="truncate text-2xl font-extrabold tracking-tight">
                {project.name}
              </h1>
              {isInternal(profile) ? (
                <Link
                  href={`/projects/${project.id}/edit`}
                  className="shrink-0 text-xs font-bold text-accent hover:underline"
                >
                  Edit
                </Link>
              ) : null}
            </div>
            <p className="mt-0.5 text-sm text-ink-soft">
              {project.client_name}
              {project.phase ? ` · ${project.phase}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={project.status} />
            <RagBadge rag={project.health} />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex-1">
            <ProgressBar value={project.progress} />
          </div>
          <span className="text-xs font-bold text-ink-soft">
            {project.progress}% · due {formatDate(project.target_end_date)}
          </span>
        </div>
      </div>

      <ProjectTabs projectId={project.id} />
      {children}
    </>
  );
}
