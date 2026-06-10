import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { RagBadge } from "@/components/ui";
import { formatDate } from "@/lib/labels";
import type { StatusReport } from "@/lib/types";

export const metadata = { title: "Status report" };

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string; reportId: string }>;
}) {
  const { reportId } = await params;
  const profile = await getProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("status_reports")
    .select("*")
    .eq("id", reportId)
    .single();
  if (!data) notFound();
  const report = data as StatusReport;

  const sections = [
    { label: "Highlights", content: report.highlights },
    { label: "Risks & issues", content: report.risks },
    { label: "Next steps", content: report.next_steps },
  ].filter((s) => s.content.trim());

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-6">
        <div className="mb-1 flex items-start justify-between gap-3">
          <h2 className="text-xl font-extrabold tracking-tight">
            {report.title}
          </h2>
          <RagBadge rag={report.rag} />
        </div>
        <p className="mb-5 text-xs text-ink-soft">
          {report.period} · {formatDate(report.created_at)}
          {isInternal(profile) && !report.published ? " · Draft (internal only)" : ""}
        </p>

        <p className="prose-plain mb-6">{report.summary}</p>

        <div className="flex flex-col gap-5">
          {sections.map((s) => (
            <section key={s.label}>
              <h3 className="mb-1.5 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                {s.label}
              </h3>
              <p className="prose-plain">{s.content}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
