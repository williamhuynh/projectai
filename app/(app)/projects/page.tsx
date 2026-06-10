import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { EmptyState, PageHeader, ProgressBar, RagBadge, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/labels";
import type { Project } from "@/lib/types";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const profile = await getProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("*")
    .order("updated_at", { ascending: false });
  const projects = (data ?? []) as Project[];

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} project${projects.length === 1 ? "" : "s"}`}
        action={
          isInternal(profile) ? (
            <Link href="/projects/new" className="btn-primary">
              New project
            </Link>
          ) : undefined
        }
      />

      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          hint="Projects you can access will appear here."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="card block p-4 transition hover:border-accent"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-extrabold">{p.name}</p>
                  <p className="truncate text-xs text-ink-soft">
                    {p.client_name}
                  </p>
                </div>
                <RagBadge rag={p.health} />
              </div>
              {p.description ? (
                <p className="mb-3 line-clamp-2 text-sm text-ink-soft">
                  {p.description}
                </p>
              ) : null}
              <ProgressBar value={p.progress} />
              <div className="mt-2.5 flex items-center justify-between text-xs text-ink-soft">
                <StatusBadge status={p.status} />
                <span>Due {formatDate(p.target_end_date)}</span>
              </div>
              {p.tags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-bold text-ink-soft"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
