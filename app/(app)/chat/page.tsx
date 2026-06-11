import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import Chat, { type ConversationSummary } from "@/components/Chat";
import { deleteConversation } from "@/lib/actions";

export const metadata = { title: "Ask AI" };

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string; q?: string; c?: string }>;
}) {
  await getProfile();
  const { project, q, c } = await searchParams;
  const supabase = await createClient();

  // Resume an existing conversation if requested.
  let initialMessages: { role: "user" | "assistant"; content: string }[] = [];
  let activeProjectId = project;
  if (c) {
    const [{ data: conversation }, { data: msgs }] = await Promise.all([
      supabase
        .from("conversations")
        .select("id, project_id")
        .eq("id", c)
        .single(),
      supabase
        .from("chat_messages")
        .select("role, content")
        .eq("conversation_id", c)
        .order("created_at"),
    ]);
    if (conversation) {
      initialMessages = (msgs ?? []) as typeof initialMessages;
      activeProjectId = conversation.project_id ?? project;
    }
  }

  let projectName: string | undefined;
  if (activeProjectId) {
    const { data } = await supabase
      .from("projects")
      .select("name")
      .eq("id", activeProjectId)
      .single();
    projectName = data?.name;
  }

  const { data: history } = await supabase
    .from("conversations")
    .select("id, title, updated_at, project_id")
    .order("updated_at", { ascending: false })
    .limit(15);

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
      <Chat
        key={c ?? "new"}
        projectId={activeProjectId}
        projectName={projectName}
        initialQuestion={q}
        initialMessages={initialMessages}
        conversationId={c}
        history={(history ?? []) as ConversationSummary[]}
        deleteConversationAction={deleteConversation}
      />
    </>
  );
}
