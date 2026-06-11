import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isInternal } from "@/lib/auth";
import { EmptyState, VisibilityBadge } from "@/components/ui";
import { ARTEFACT_TYPE_LABELS, timeAgo } from "@/lib/labels";
import { deleteArtefact, reingestArtefact } from "@/lib/actions";
import type { Artefact } from "@/lib/types";

export const metadata = { title: "Artefacts" };

function TypeIcon({ isFile }: { isFile: boolean }) {
  return isFile ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

export default async function ArtefactsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  const internal = isInternal(profile);
  const supabase = await createClient();
  const { data } = await supabase
    .from("artefacts")
    .select("*")
    .eq("project_id", id)
    .order("created_at", { ascending: false });
  const artefacts = (data ?? []) as Artefact[];

  return (
    <>
      {internal ? (
        <div className="mb-4 flex justify-end">
          <Link href={`/projects/${id}/artefacts/new`} className="btn-primary">
            Add artefact
          </Link>
        </div>
      ) : null}

      {artefacts.length === 0 ? (
        <EmptyState
          title="No artefacts yet"
          hint="Presentations, BRDs, solution designs, update packs and key links live here."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {artefacts.map((a) => {
            const isFile = Boolean(a.file_path);
            const href = isFile
              ? `/api/artefacts/${a.id}/download`
              : a.external_url ?? "#";
            return (
              <div key={a.id} className="card flex items-start gap-3.5 p-4">
                <span className="mt-0.5 text-accent">
                  <TypeIcon isFile={isFile} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={href}
                      target={isFile ? undefined : "_blank"}
                      rel="noreferrer"
                      className="font-extrabold hover:text-accent hover:underline"
                    >
                      {a.title}
                    </a>
                    {internal ? <VisibilityBadge visibility={a.visibility} /> : null}
                  </div>
                  {a.description ? (
                    <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">
                      {a.description}
                    </p>
                  ) : null}
                  {a.ai_summary ? (
                    <p className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-accent-soft/60 px-2.5 py-1.5 text-xs text-accent-strong">
                      <span className="mt-px shrink-0 font-extrabold">AI</span>
                      <span className="line-clamp-2">{a.ai_summary}</span>
                    </p>
                  ) : null}
                  <p className="mt-1.5 text-xs text-ink-soft">
                    {ARTEFACT_TYPE_LABELS[a.type]} · {a.version} ·{" "}
                    {timeAgo(a.created_at)}
                    {a.file_name ? ` · ${a.file_name}` : ""}
                  </p>
                  {internal && isFile && !a.ai_summary ? (
                    <form action={reingestArtefact.bind(null, a.id, id)}>
                      <button className="mt-1.5 text-xs font-bold text-accent hover:underline">
                        Summarise with AI
                      </button>
                    </form>
                  ) : null}
                </div>
                {internal ? (
                  <form action={deleteArtefact.bind(null, a.id, id)}>
                    <button
                      className="text-xs font-bold text-ink-soft hover:text-rag-red"
                      title="Delete"
                    >
                      ✕
                    </button>
                  </form>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
