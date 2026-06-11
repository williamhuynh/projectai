import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { EmptyState, VisibilityBadge } from "@/components/ui";
import { formatDate } from "@/lib/labels";
import { deleteRisk, setRiskStatus } from "@/lib/actions";
import type { Risk } from "@/lib/types";

export const metadata = { title: "Risks" };

const SEVERITY_STYLES: Record<Risk["severity"], string> = {
  low: "bg-rag-green-soft text-rag-green",
  medium: "bg-rag-amber-soft text-rag-amber",
  high: "bg-rag-red-soft text-rag-red",
  critical: "bg-rag-red text-canvas",
};

const STATUS_STYLES: Record<Risk["status"], string> = {
  open: "bg-rag-red-soft text-rag-red",
  mitigating: "bg-rag-amber-soft text-rag-amber",
  closed: "bg-zinc-200 text-zinc-600",
};

export default async function RisksPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  const internal = isInternal(profile);
  const supabase = await createClient();
  const { data } = await supabase
    .from("risks")
    .select("*")
    .eq("project_id", id)
    .order("status")
    .order("severity", { ascending: false });
  const risks = (data ?? []) as Risk[];
  const open = risks.filter((r) => r.status !== "closed");
  const closed = risks.filter((r) => r.status === "closed");

  function RiskCard({ risk }: { risk: Risk }) {
    return (
      <article className="card p-4">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <h3 className="font-extrabold">{risk.title}</h3>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${SEVERITY_STYLES[risk.severity]}`}
          >
            {risk.severity}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${STATUS_STYLES[risk.status]}`}
          >
            {risk.status}
          </span>
          {internal ? <VisibilityBadge visibility={risk.visibility} /> : null}
        </div>
        {risk.description ? (
          <p className="prose-plain">{risk.description}</p>
        ) : null}
        {risk.mitigation ? (
          <div className="mt-3">
            <p className="text-xs font-extrabold uppercase tracking-wide text-ink-soft">
              Mitigation
            </p>
            <p className="prose-plain mt-1">{risk.mitigation}</p>
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-soft">
            {risk.owner ? `Owner: ${risk.owner} · ` : ""}Likelihood{" "}
            {risk.likelihood} · raised {formatDate(risk.created_at)}
          </p>
          {internal ? (
            <span className="flex items-center gap-3">
              <form
                action={setRiskStatus.bind(null, risk.id, id)}
                className="flex items-center gap-1.5"
              >
                <select
                  name="status"
                  defaultValue={risk.status}
                  className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-bold"
                >
                  <option value="open">Open</option>
                  <option value="mitigating">Mitigating</option>
                  <option value="closed">Closed</option>
                </select>
                <button className="text-xs font-bold text-accent hover:underline">
                  Save
                </button>
              </form>
              <form action={deleteRisk.bind(null, risk.id, id)}>
                <button
                  className="text-xs font-bold text-ink-soft hover:text-rag-red"
                  title="Delete"
                >
                  ✕
                </button>
              </form>
            </span>
          ) : null}
        </div>
      </article>
    );
  }

  return (
    <>
      {internal ? (
        <div className="mb-4 flex justify-end">
          <Link href={`/projects/${id}/risks/new`} className="btn-primary">
            Raise risk
          </Link>
        </div>
      ) : null}

      {risks.length === 0 ? (
        <EmptyState
          title="No risks on the register"
          hint="Track risks with severity, likelihood, owner and mitigation — they flow straight into AI-drafted status reports."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {open.map((r) => (
            <RiskCard key={r.id} risk={r} />
          ))}
          {closed.length > 0 ? (
            <>
              <h2 className="mt-4 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                Closed
              </h2>
              {closed.map((r) => (
                <RiskCard key={r.id} risk={r} />
              ))}
            </>
          ) : null}
        </div>
      )}
    </>
  );
}
