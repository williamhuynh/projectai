import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { PageHeader, ProgressBar, RagBadge, StatusBadge, EmptyState } from "@/components/ui";
import { formatDate, timeAgo } from "@/lib/labels";
import ActivityFeed, { type ActivityRow } from "@/components/ActivityFeed";
import type { Milestone, Project, StatusReport } from "@/lib/types";

export default async function DashboardPage() {
  const profile = await getProfile();
  const supabase = await createClient();

  const [
    { data: projects },
    { data: reports },
    { data: artefacts },
    { data: milestones },
    { data: activity },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("status_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("artefacts")
      .select("id, title, type, project_id, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("milestones")
      .select("*")
      .neq("status", "done")
      .not("due_date", "is", null)
      .order("due_date", { ascending: true })
      .limit(6),
    supabase
      .from("activity")
      .select("id, kind, summary, created_at, project_id, profiles:actor(full_name)")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const all = (projects ?? []) as Project[];
  const active = all.filter((p) => p.status !== "completed");
  const atRisk = active.filter((p) => p.health !== "green");
  const projectName = (id: string) => all.find((p) => p.id === id)?.name ?? "";

  const firstName = (profile.full_name || profile.email).split(" ")[0];

  return (
    <>
      <PageHeader
        title={`Hello, ${firstName}`}
        subtitle={
          isInternal(profile)
            ? "Your delivery portfolio at a glance."
            : "Here's the latest on your projects."
        }
        action={
          <Link href="/chat" className="btn-secondary">
            Ask AI about your projects
          </Link>
        }
      />

      {/* Portfolio stats */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="card p-4">
          <p className="text-2xl font-extrabold">{active.length}</p>
          <p className="text-xs font-bold text-ink-soft">Active projects</p>
        </div>
        <div className="card p-4">
          <p className="text-2xl font-extrabold text-rag-amber">
            {atRisk.length}
          </p>
          <p className="text-xs font-bold text-ink-soft">Need attention</p>
        </div>
        <div className="card p-4">
          <p className="text-2xl font-extrabold">
            {all.filter((p) => p.status === "completed").length}
          </p>
          <p className="text-xs font-bold text-ink-soft">Completed</p>
        </div>
      </div>

      {/* Active projects */}
      <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
        Active projects
      </h2>
      {active.length === 0 ? (
        <EmptyState
          title="No projects yet"
          hint={
            isInternal(profile)
              ? "Create your first project to start tracking delivery."
              : "You'll see your projects here once your team adds you."
          }
          action={
            isInternal(profile) ? (
              <Link href="/projects/new" className="btn-primary">
                New project
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="mb-8 grid gap-3 sm:grid-cols-2">
          {active.slice(0, 6).map((p) => (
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
              <ProgressBar value={p.progress} />
              <div className="mt-2.5 flex items-center justify-between text-xs text-ink-soft">
                <StatusBadge status={p.status} />
                <span>Due {formatDate(p.target_end_date)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Latest activity */}
      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Latest status reports
          </h2>
          <div className="card divide-y divide-line">
            {(reports ?? []).length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-soft">No reports yet.</p>
            ) : (
              ((reports ?? []) as StatusReport[]).map((r) => (
                <Link
                  key={r.id}
                  href={`/projects/${r.project_id}/reports/${r.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-canvas"
                >
                  <RagBadge rag={r.rag} label=" " />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{r.title}</p>
                    <p className="truncate text-xs text-ink-soft">
                      {projectName(r.project_id)} · {timeAgo(r.created_at)}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Upcoming milestones
          </h2>
          <div className="card divide-y divide-line">
            {(milestones ?? []).length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-soft">
                No upcoming milestones.
              </p>
            ) : (
              ((milestones ?? []) as Milestone[]).map((m) => {
                const overdue =
                  m.due_date !== null &&
                  new Date(m.due_date) < new Date(new Date().toDateString());
                return (
                  <Link
                    key={m.id}
                    href={`/projects/${m.project_id}`}
                    className="flex items-center gap-3 px-4 py-3 transition hover:bg-canvas"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{m.title}</p>
                      <p className="truncate text-xs text-ink-soft">
                        {projectName(m.project_id)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold ${
                        overdue ? "text-rag-red" : "text-ink-soft"
                      }`}
                    >
                      {formatDate(m.due_date)}
                      {overdue ? " · overdue" : ""}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Recent artefacts
          </h2>
          <div className="card divide-y divide-line">
            {(artefacts ?? []).length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-soft">
                No artefacts yet.
              </p>
            ) : (
              (artefacts ?? []).map((a) => (
                <Link
                  key={a.id}
                  href={`/projects/${a.project_id}/artefacts`}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-canvas"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{a.title}</p>
                    <p className="truncate text-xs text-ink-soft">
                      {projectName(a.project_id)} · {timeAgo(a.created_at)}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Recent activity
          </h2>
          <div className="card">
            <ActivityFeed
              items={((activity ?? []) as unknown as (ActivityRow & {
                project_id: string;
              })[]).map((a) => ({
                ...a,
                projectName: projectName(a.project_id),
              }))}
            />
          </div>
        </section>
      </div>
    </>
  );
}
