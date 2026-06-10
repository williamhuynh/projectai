import { redirect } from "next/navigation";
import { createReport } from "@/lib/actions";
import { getProfile, isInternal } from "@/lib/auth";

export const metadata = { title: "New status report" };

export default async function NewReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!isInternal(profile)) redirect(`/projects/${id}/reports`);

  return (
    <div className="mx-auto max-w-2xl">
      <form action={createReport.bind(null, id)} className="card flex flex-col gap-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Title</label>
            <input name="title" required className="input" placeholder="Weekly status — w/c 9 June" />
          </div>
          <div>
            <label className="label">Period</label>
            <input name="period" className="input" placeholder="9–13 June 2026" />
          </div>
        </div>
        <div>
          <label className="label">Overall RAG</label>
          <select name="rag" className="input" defaultValue="green">
            <option value="green">Green — on track</option>
            <option value="amber">Amber — at risk</option>
            <option value="red">Red — off track</option>
          </select>
        </div>
        <div>
          <label className="label">Summary</label>
          <textarea name="summary" rows={3} required className="input" placeholder="One-paragraph summary of where the project is." />
        </div>
        <div>
          <label className="label">Highlights / progress this period</label>
          <textarea name="highlights" rows={4} className="input" placeholder="- Completed X&#10;- Demoed Y" />
        </div>
        <div>
          <label className="label">Risks & issues</label>
          <textarea name="risks" rows={3} className="input" placeholder="- Risk and mitigation" />
        </div>
        <div>
          <label className="label">Next steps</label>
          <textarea name="next_steps" rows={3} className="input" placeholder="- What happens next period" />
        </div>
        <label className="flex items-center gap-2.5 text-sm font-bold">
          <input type="checkbox" name="published" className="h-4 w-4 accent-[#0f766e]" />
          Publish immediately (visible to the client)
        </label>
        <button className="btn-primary self-start">Save report</button>
      </form>
    </div>
  );
}
