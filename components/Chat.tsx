"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Markdown from "@/components/Markdown";
import { timeAgo } from "@/lib/labels";

type Message = { role: "user" | "assistant"; content: string };
export type ConversationSummary = {
  id: string;
  title: string;
  updated_at: string;
  project_id: string | null;
};

const SUGGESTIONS = [
  "Summarise the current status of my projects",
  "What are the biggest risks right now?",
  "Find prior projects where we built a RAG solution",
  "What architecture decisions were made and why?",
];

export default function Chat({
  projectId,
  projectName,
  initialQuestion,
  initialMessages,
  conversationId,
  history,
  deleteConversationAction,
}: {
  projectId?: string;
  projectName?: string;
  initialQuestion?: string;
  initialMessages?: Message[];
  conversationId?: string;
  history?: ConversationSummary[];
  deleteConversationAction?: (id: string) => Promise<void>;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(initialMessages ?? []);
  const [pastChats, setPastChats] = useState<ConversationSummary[]>(
    history ?? []
  );
  const [input, setInput] = useState(initialQuestion ?? "");
  const [busy, setBusy] = useState(false);
  const conversationIdRef = useRef<string | null>(conversationId ?? null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;

    const history: Message[] = [...messages, { role: "user", content: question }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          projectId: projectId ?? null,
          conversationId: conversationIdRef.current,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Request failed (${response.status})`);
      }

      const convId = response.headers.get("X-Conversation-Id");
      if (convId) conversationIdRef.current = convId;

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistant = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        assistant += decoder.decode(value, { stream: true });
        const snapshot = assistant;
        setMessages([...history, { role: "assistant", content: snapshot }]);
      }
    } catch {
      setMessages([
        ...history,
        {
          role: "assistant",
          content: "Sorry — I couldn't reach the assistant. Please try again.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-[calc(100dvh-220px)] min-h-[420px] flex-col md:h-[calc(100dvh-180px)]">
      {messages.length > 0 ? (
        <div className="mb-2 flex justify-end">
          <button
            onClick={() => {
              conversationIdRef.current = null;
              setMessages([]);
              router.push(projectId ? `/chat?project=${projectId}` : "/chat");
            }}
            className="text-xs font-bold text-accent hover:underline"
          >
            + New chat
          </button>
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto pb-4">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-md flex-col justify-center gap-5">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-strong">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 8V4H8" />
                  <rect width="16" height="12" x="4" y="8" rx="2" />
                  <path d="M2 14h2" />
                  <path d="M20 14h2" />
                  <path d="M15 13v2" />
                  <path d="M9 13v2" />
                </svg>
              </div>
              <div>
                <p className="font-extrabold">
                  Ask anything about {projectName ?? "your projects"}
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  Status, risks, decisions, documents, prior solutions — answers
                  only draw on what you're allowed to see.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink-soft transition hover:border-accent hover:text-accent"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {pastChats.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-ink-soft">
                  Recent conversations
                </p>
                <ul className="card divide-y divide-line">
                  {pastChats.map((c) => (
                    <li key={c.id} className="flex items-center gap-2 px-3.5 py-2.5">
                      <Link
                        href={`/chat?c=${c.id}`}
                        className="min-w-0 flex-1 hover:text-accent"
                      >
                        <p className="truncate text-sm font-bold">{c.title}</p>
                        <p className="text-xs text-ink-soft">
                          {timeAgo(c.updated_at)}
                        </p>
                      </Link>
                      {deleteConversationAction ? (
                        <button
                          onClick={async () => {
                            setPastChats((p) => p.filter((x) => x.id !== c.id));
                            await deleteConversationAction(c.id);
                          }}
                          className="text-xs font-bold text-ink-soft hover:text-rag-red"
                          title="Delete conversation"
                        >
                          ✕
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={m.role === "user" ? "flex justify-end" : "flex"}
              >
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-sm font-medium text-canvas whitespace-pre-wrap"
                      : "max-w-[92%] rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3 text-sm leading-relaxed"
                  }
                >
                  {m.role === "assistant" ? (
                    m.content ? (
                      <Markdown content={m.content} />
                    ) : busy && i === messages.length - 1 ? (
                      <span className="inline-flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:0ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:300ms]" />
                      </span>
                    ) : (
                      ""
                    )
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-end gap-2 border-t border-line bg-canvas pt-3"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          rows={1}
          placeholder={
            projectName ? `Ask about ${projectName}…` : "Ask about your projects…"
          }
          className="input max-h-32 flex-1 resize-none"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="btn-primary !px-3.5"
          title="Send"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m22 2-7 20-4-9-9-4Z" />
            <path d="M22 2 11 13" />
          </svg>
        </button>
      </form>
    </div>
  );
}
