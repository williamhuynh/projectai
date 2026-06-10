import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import Chat from "@/components/Chat";

export const metadata = { title: "Ask AI" };

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string; q?: string }>;
}) {
  await getProfile();
  const { project, q } = await searchParams;

  let projectName: string | undefined;
  if (project) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("projects")
      .select("name")
      .eq("id", project)
      .single();
    projectName = data?.name;
  }

  return (
    <>
      <PageHeader
        title="Ask AI"
        subtitle={
          projectName
            ? `Scoped to ${projectName}`
            : "Your delivery copilot across every project you can access."
        }
      />
      <Chat projectId={project} projectName={projectName} initialQuestion={q} />
    </>
  );
}
