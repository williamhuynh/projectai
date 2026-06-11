import { redirect } from "next/navigation";
import { createReport } from "@/lib/actions";
import { getProfile, isInternal } from "@/lib/auth";
import ReportForm from "@/components/ReportForm";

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
      <ReportForm projectId={id} action={createReport.bind(null, id)} />
    </div>
  );
}
