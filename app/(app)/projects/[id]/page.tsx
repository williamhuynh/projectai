import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { EmptyState, RagBadge, VisibilityBadge } from "@/components/ui";
import { ARTEFACT_TYPE_LABELS, formatDate, timeAgo } from "@/lib/labels";
import { addMember, removeMember } from "@/lib/actions";
import Milestones from "@/components/Milestones";
import ActivityFeed, { type ActivityRow } from "@/components/ActivityFeed";
import type {
  Artefact,
  Decision,
  Milestone,
  Profile,
  Project,
  StatusReport,
} from "@/lib/types";

export default async function ProjectOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  const supabase = await createClient();

  const [
    { data: project },
    { data: reports },
    { data: artefacts },
    { data: decisions },
    { data: members },
    { data: milestones },
    { data: activity },
  ] = await Promise.all([
    supabase.from("projects").select("*").eq("id", id).single(),
    supabase
      .from("status_reports")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("artefacts")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(4),
    supabase
      .from("decisions")
      .select("*")
      .eq("project_id", id)
      .order("decided_on", { ascending: false })
      .limit(3),
    supabase
      .from("project_members")
      .select("member_role, profiles(id, full_name, email, role, organisation)")
      .eq("project_id", id),
    supabase
      .from("milestones")
      .select("*")
      .eq("project_id", id)
      .order("due_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("activity")
      .select("id, kind, summary, created_at, profiles:actor(full_name)")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (!project) notFound();
  const p = project as Project;
  const latestReport = (reports ?? [])[0] as StatusReport | undefined;
  const internal = isInternal(profile);

  // Internal users can add anyone with an account to a project
  let allUsers: Profile[] = [];
  if (internal) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("full_name");
    allUsers = (data ?? []) as Profile[];
  }
  const memberIds = new Set(
    (members ?? []).map((m) => (m.profiles as unknown as Profile)?.id)
  );

  return (
    <div className="grid gap-6 md:grid-cols-5">
      <div className="flex flex-col gap-6 md:col-span-3">
        {p.description ? (
          <section className="card p-5">
            <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
              About
            </h2>
            <p className="prose-plain">{p.description}</p>
          </section>
        ) : null}

        <Milestones
          projectId={id}
          milestones={(milestones ?? []) as Milestone[]}
          internal={internal}
        />

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-soft">
              Latest status
            </h2>
            <Link
              href={`/projects/${id}/reports`}
              className="text-xs font-bold text-accent hover:underline"
            >
              All reports
            </Link>
          </div>
          {latestReport ? (
            <Link
              href={`/projects/${id}/reports/${latestReport.id}`}
              className="block rounded-xl border border-line p-4 transition hover:border-accent"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-bold">{latestReport.title}</p>
                <RagBadge rag={latestReport.rag} />
              </div>
              <p className="line-clamp-3 text-sm text-ink-soft">
                {latestReport.summary}
              </p>
              <p className="mt-2 text-xs text-ink-soft">
                {latestReport.period} · {timeAgo(latestReport.created_at)}
                {internal && !latestReport.published ? " · Draft" : ""}
              </p>
            </Link>
          ) : (
            <p className="text-sm text-ink-soft">No status reports yet.</p>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-soft">
              Recent artefacts
            </h2>
            <Link
              href={`/projects/${id}/artefacts`}
              className="text-xs font-bold text-accent hover:underline"
            >
              All artefacts
            </Link>
          </div>
          {(artefacts ?? []).length === 0 ? (
            <p className="text-sm text-ink-soft">No artefacts yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {((artefacts ?? []) as Artefact[]).map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{a.title}</p>
                    <p className="text-xs text-ink-soft">
                      {ARTEFACT_TYPE_LABELS[a.type]} · {a.version} ·{" "}
                      {timeAgo(a.created_at)}
                    </p>
                  </div>
                  {internal ? <VisibilityBadge visibility={a.visibility} /> : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-soft">
              Key decisions
            </h2>
            <Link
              href={`/projects/${id}/decisions`}
              className="text-xs font-bold text-accent hover:underline"
            >
              All decisions
            </Link>
          </div>
          {(decisions ?? []).length === 0 ? (
            <p className="text-sm text-ink-soft">No decisions logged yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {((decisions ?? []) as Decision[]).map((d) => (
                <li key={d.id} className="py-2.5">
                  <p className="text-sm font-bold">{d.title}</p>
                  <p className="line-clamp-2 text-xs text-ink-soft">
                    {d.decision}
                  </p>
                  <p className="mt-1 text-xs text-ink-soft">
                    {formatDate(d.decided_on)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-col gap-6 md:col-span-2">
        <section className="card p-5">
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Details
          </h2>
          <dl className="flex flex-col gap-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-soft">Start</dt>
              <dd className="font-bold">{formatDate(p.start_date)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-soft">Target end</dt>
              <dd className="font-bold">{formatDate(p.target_end_date)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-soft">Phase</dt>
              <dd className="font-bold">{p.phase || "—"}</dd>
            </div>
          </dl>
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
          <Link
            href={`/chat?project=${p.id}`}
            className="btn-secondary mt-4 w-full"
          >
            Ask AI about this project
          </Link>
        </section>

        <section className="card p-5">
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Team & access
          </h2>
          {(members ?? []).length === 0 ? (
            <p className="text-sm text-ink-soft">No members added.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {(members ?? []).map((m) => {
                const person = m.profiles as unknown as Profile;
                if (!person) return null;
                return (
                  <li key={person.id} className="flex items-center gap-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">
                        {person.full_name || person.email}
                      </p>
                      <p className="text-xs capitalize text-ink-soft">
                        {m.member_role}
                        {person.organisation ? ` · ${person.organisation}` : ""}
                      </p>
                    </div>
                    {internal ? (
                      <form
                        action={removeMember.bind(null, id, person.id)}
                      >
                        <button
                          className="text-xs font-bold text-ink-soft hover:text-rag-red"
                          title="Remove"
                        >
                          ✕
                        </button>
                      </form>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          {internal ? (
            <form
              action={addMember.bind(null, id)}
              className="mt-4 flex flex-col gap-2 border-t border-line pt-4"
            >
              <select name="user_id" required className="input">
                <option value="">Add a person…</option>
                {allUsers
                  .filter((u) => !memberIds.has(u.id))
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name || u.email} ({u.role})
                    </option>
                  ))}
              </select>
              <div className="flex gap-2">
                <select name="member_role" className="input">
                  <option value="member">Team member</option>
                  <option value="lead">Lead</option>
                  <option value="client">Client</option>
                </select>
                <button className="btn-primary shrink-0">Add</button>
              </div>
            </form>
          ) : null}
        </section>

        <section className="card overflow-hidden">
          <h2 className="px-5 pt-5 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Recent activity
          </h2>
          <div className="mt-2">
            <ActivityFeed items={(activity ?? []) as unknown as ActivityRow[]} />
          </div>
        </section>
      </div>
    </div>
  );
}
