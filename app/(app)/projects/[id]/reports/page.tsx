import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { EmptyState, RagBadge } from "@/components/ui";
import { timeAgo } from "@/lib/labels";
import { setReportPublished } from "@/lib/actions";
import type { StatusReport } from "@/lib/types";

export const metadata = { title: "Status reports" };

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  const internal = isInternal(profile);
  const supabase = await createClient();
  const { data } = await supabase
    .from("status_reports")
    .select("*")
    .eq("project_id", id)
    .order("created_at", { ascending: false });
  const reports = (data ?? []) as StatusReport[];

  return (
    <>
      {internal ? (
        <div className="mb-4 flex justify-end">
          <Link href={`/projects/${id}/reports/new`} className="btn-primary">
            New report
          </Link>
        </div>
      ) : null}

      {reports.length === 0 ? (
        <EmptyState
          title="No status reports yet"
          hint={
            internal
              ? "Publish a report to keep your client up to date."
              : "Your team will publish status updates here."
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {reports.map((r) => (
            <div key={r.id} className="card p-4">
              <Link href={`/projects/${id}/reports/${r.id}`} className="block">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <p className="font-extrabold">{r.title}</p>
                  <RagBadge rag={r.rag} />
                </div>
                <p className="line-clamp-2 text-sm text-ink-soft">{r.summary}</p>
                <p className="mt-2 text-xs text-ink-soft">
                  {r.period} · {timeAgo(r.created_at)}
                </p>
              </Link>
              {internal ? (
                <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                  <span
                    className={`text-xs font-bold ${
                      r.published ? "text-rag-green" : "text-rag-amber"
                    }`}
                  >
                    {r.published ? "Published — client can see this" : "Draft — internal only"}
                  </span>
                  <form
                    action={setReportPublished.bind(null, r.id, id, !r.published)}
                  >
                    <button className="text-xs font-bold text-accent hover:underline">
                      {r.published ? "Unpublish" : "Publish"}
                    </button>
                  </form>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
