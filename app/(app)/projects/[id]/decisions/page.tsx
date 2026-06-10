import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { EmptyState, VisibilityBadge } from "@/components/ui";
import { formatDate } from "@/lib/labels";
import type { Decision } from "@/lib/types";

export const metadata = { title: "Decisions" };

const DECISION_STATUS_STYLES: Record<Decision["status"], string> = {
  proposed: "bg-sky-100 text-sky-800",
  accepted: "bg-rag-green-soft text-rag-green",
  superseded: "bg-zinc-200 text-zinc-600",
};

export default async function DecisionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  const internal = isInternal(profile);
  const supabase = await createClient();
  const { data } = await supabase
    .from("decisions")
    .select("*")
    .eq("project_id", id)
    .order("decided_on", { ascending: false });
  const decisions = (data ?? []) as Decision[];

  return (
    <>
      {internal ? (
        <div className="mb-4 flex justify-end">
          <Link href={`/projects/${id}/decisions/new`} className="btn-primary">
            Log decision
          </Link>
        </div>
      ) : null}

      {decisions.length === 0 ? (
        <EmptyState
          title="No decisions logged"
          hint="A decision log keeps the why behind your architecture and design choices — gold for reuse on future projects."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {decisions.map((d) => (
            <article key={d.id} className="card p-4">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <h3 className="font-extrabold">{d.title}</h3>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${DECISION_STATUS_STYLES[d.status]}`}
                >
                  {d.status}
                </span>
                {internal ? <VisibilityBadge visibility={d.visibility} /> : null}
              </div>
              <p className="prose-plain">{d.decision}</p>
              {d.rationale ? (
                <div className="mt-3">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-ink-soft">
                    Why
                  </p>
                  <p className="prose-plain mt-1">{d.rationale}</p>
                </div>
              ) : null}
              {d.alternatives ? (
                <div className="mt-3">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-ink-soft">
                    Alternatives considered
                  </p>
                  <p className="prose-plain mt-1">{d.alternatives}</p>
                </div>
              ) : null}
              <p className="mt-3 text-xs text-ink-soft">
                Decided {formatDate(d.decided_on)}
              </p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
