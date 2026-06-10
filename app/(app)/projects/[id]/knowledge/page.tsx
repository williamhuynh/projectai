import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { EmptyState, VisibilityBadge } from "@/components/ui";
import { KNOWLEDGE_SECTION_LABELS, timeAgo } from "@/lib/labels";
import { deleteKnowledgeEntry } from "@/lib/actions";
import type { KnowledgeEntry, KnowledgeSection } from "@/lib/types";

export const metadata = { title: "Knowledge" };

const SECTION_ORDER: KnowledgeSection[] = [
  "use_case",
  "requirements",
  "solution",
  "architecture",
  "integrations",
  "links",
  "lessons_learned",
  "other",
];

export default async function KnowledgePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  const internal = isInternal(profile);
  const supabase = await createClient();
  const { data } = await supabase
    .from("knowledge_entries")
    .select("*")
    .eq("project_id", id)
    .order("updated_at", { ascending: false });
  const entries = (data ?? []) as KnowledgeEntry[];

  const grouped = SECTION_ORDER.map((section) => ({
    section,
    items: entries.filter((e) => e.section === section),
  })).filter((g) => g.items.length > 0);

  return (
    <>
      {internal ? (
        <div className="mb-4 flex justify-end">
          <Link href={`/projects/${id}/knowledge/new`} className="btn-primary">
            Add entry
          </Link>
        </div>
      ) : null}

      {entries.length === 0 ? (
        <EmptyState
          title="No knowledge captured yet"
          hint="Capture the use case, requirements, solution and architecture here. This is what makes the next project faster — and what the AI assistant draws on."
        />
      ) : (
        <div className="flex flex-col gap-6">
          {grouped.map((group) => (
            <section key={group.section}>
              <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                {KNOWLEDGE_SECTION_LABELS[group.section]}
              </h2>
              <div className="flex flex-col gap-3">
                {group.items.map((entry) => (
                  <article key={entry.id} className="card p-4">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold">{entry.title}</h3>
                      {internal ? (
                        <VisibilityBadge visibility={entry.visibility} />
                      ) : null}
                      {internal ? (
                        <span className="ml-auto flex items-center gap-3">
                          <Link
                            href={`/projects/${id}/knowledge/new?edit=${entry.id}`}
                            className="text-xs font-bold text-accent hover:underline"
                          >
                            Edit
                          </Link>
                          <form
                            action={deleteKnowledgeEntry.bind(null, entry.id, id)}
                          >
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
                    <p className="prose-plain">{entry.content}</p>
                    <p className="mt-2 text-xs text-ink-soft">
                      Updated {timeAgo(entry.updated_at)}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
