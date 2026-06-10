import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveKnowledgeEntry } from "@/lib/actions";
import { getProfile, isInternal } from "@/lib/auth";
import { KNOWLEDGE_SECTION_LABELS } from "@/lib/labels";
import type { KnowledgeEntry } from "@/lib/types";

export const metadata = { title: "Knowledge entry" };

export default async function NewKnowledgePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { id } = await params;
  const { edit } = await searchParams;
  const profile = await getProfile();
  if (!isInternal(profile)) redirect(`/projects/${id}/knowledge`);

  let entry: KnowledgeEntry | undefined;
  if (edit) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("knowledge_entries")
      .select("*")
      .eq("id", edit)
      .single();
    entry = (data as KnowledgeEntry) ?? undefined;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <form
        action={saveKnowledgeEntry.bind(null, id)}
        className="card flex flex-col gap-4 p-5"
      >
        <input type="hidden" name="id" value={entry?.id ?? ""} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Section</label>
            <select
              name="section"
              className="input"
              defaultValue={entry?.section ?? "use_case"}
            >
              {Object.entries(KNOWLEDGE_SECTION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Visibility</label>
            <select
              name="visibility"
              className="input"
              defaultValue={entry?.visibility ?? "internal"}
            >
              <option value="internal">Internal only</option>
              <option value="client">Client visible</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label">Title</label>
          <input
            name="title"
            required
            defaultValue={entry?.title}
            className="input"
            placeholder="Agent architecture overview"
          />
        </div>
        <div>
          <label className="label">Content</label>
          <textarea
            name="content"
            rows={10}
            required
            defaultValue={entry?.content}
            className="input"
            placeholder="Write it for the next team member who picks this up — and for the AI assistant, which searches this text."
          />
        </div>
        <button className="btn-primary self-start">
          {entry ? "Save changes" : "Add entry"}
        </button>
      </form>
    </div>
  );
}
