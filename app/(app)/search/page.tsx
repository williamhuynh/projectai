import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { EmptyState, PageHeader } from "@/components/ui";
import { ARTEFACT_TYPE_LABELS, KNOWLEDGE_SECTION_LABELS } from "@/lib/labels";
import type {
  Artefact,
  Decision,
  KnowledgeEntry,
  Project,
  Risk,
  StatusReport,
} from "@/lib/types";

export const metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await getProfile();
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const supabase = await createClient();

  let projects: Project[] = [];
  let artefacts: Artefact[] = [];
  let decisions: Decision[] = [];
  let knowledge: KnowledgeEntry[] = [];
  let reports: StatusReport[] = [];
  let risks: Risk[] = [];
  let projectIndex = new Map<string, string>();

  if (query) {
    const [p, a, d, k, r, rk, allProjects] = await Promise.all([
      supabase
        .from("projects")
        .select("*")
        .or(`name.ilike.%${query}%,description.ilike.%${query}%,client_name.ilike.%${query}%`)
        .limit(10),
      supabase
        .from("artefacts")
        .select("*")
        .textSearch("search", query, { type: "websearch" })
        .limit(15),
      supabase
        .from("decisions")
        .select("*")
        .textSearch("search", query, { type: "websearch" })
        .limit(15),
      supabase
        .from("knowledge_entries")
        .select("*")
        .textSearch("search", query, { type: "websearch" })
        .limit(15),
      supabase
        .from("status_reports")
        .select("*")
        .textSearch("search", query, { type: "websearch" })
        .limit(10),
      supabase
        .from("risks")
        .select("*")
        .textSearch("search", query, { type: "websearch" })
        .limit(10),
      supabase.from("projects").select("id, name"),
    ]);
    projects = (p.data ?? []) as Project[];
    artefacts = (a.data ?? []) as Artefact[];
    decisions = (d.data ?? []) as Decision[];
    knowledge = (k.data ?? []) as KnowledgeEntry[];
    reports = (r.data ?? []) as StatusReport[];
    risks = (rk.data ?? []) as Risk[];
    projectIndex = new Map(
      (allProjects.data ?? []).map((row) => [row.id as string, row.name as string])
    );
  }

  // `allProjects` only returns rows the user can see, so missing names mean
  // the parent project itself is out of scope — hide those results.
  artefacts = artefacts.filter((x) => projectIndex.has(x.project_id));
  decisions = decisions.filter((x) => projectIndex.has(x.project_id));
  knowledge = knowledge.filter((x) => projectIndex.has(x.project_id));
  reports = reports.filter((x) => projectIndex.has(x.project_id));
  risks = risks.filter((x) => projectIndex.has(x.project_id));

  const total =
    projects.length +
    artefacts.length +
    decisions.length +
    knowledge.length +
    reports.length +
    risks.length;

  return (
    <>
      <PageHeader
        title="Search"
        subtitle="Find artefacts, decisions and knowledge across every project you can access."
      />

      <form className="mb-6" action="/search">
        <input
          name="q"
          defaultValue={query}
          className="input text-base"
          placeholder="e.g. RAG architecture, requirements, onboarding pack…"
          autoFocus
        />
      </form>

      {!query ? (
        <EmptyState
          title="Search the whole hub"
          hint="Searches titles, descriptions, decisions and knowledge entries. For questions in plain English, try Ask AI instead."
          action={
            <Link href="/chat" className="btn-secondary">
              Ask AI
            </Link>
          }
        />
      ) : total === 0 ? (
        <EmptyState
          title={`No results for “${query}”`}
          hint="Try different keywords — or ask the AI assistant, which can dig deeper."
          action={
            <Link
              href={`/chat?q=${encodeURIComponent(query)}`}
              className="btn-secondary"
            >
              Ask AI instead
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {projects.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                Projects
              </h2>
              <div className="card divide-y divide-line">
                {projects.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="block px-4 py-3 transition hover:bg-canvas"
                  >
                    <p className="text-sm font-bold">{p.name}</p>
                    <p className="text-xs text-ink-soft">{p.client_name}</p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {artefacts.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                Artefacts
              </h2>
              <div className="card divide-y divide-line">
                {artefacts.map((a) => (
                  <Link
                    key={a.id}
                    href={`/projects/${a.project_id}/artefacts`}
                    className="block px-4 py-3 transition hover:bg-canvas"
                  >
                    <p className="text-sm font-bold">{a.title}</p>
                    <p className="text-xs text-ink-soft">
                      {ARTEFACT_TYPE_LABELS[a.type]} ·{" "}
                      {projectIndex.get(a.project_id)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {decisions.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                Decisions
              </h2>
              <div className="card divide-y divide-line">
                {decisions.map((d) => (
                  <Link
                    key={d.id}
                    href={`/projects/${d.project_id}/decisions`}
                    className="block px-4 py-3 transition hover:bg-canvas"
                  >
                    <p className="text-sm font-bold">{d.title}</p>
                    <p className="line-clamp-1 text-xs text-ink-soft">
                      {d.decision} · {projectIndex.get(d.project_id)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {reports.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                Status reports
              </h2>
              <div className="card divide-y divide-line">
                {reports.map((r) => (
                  <Link
                    key={r.id}
                    href={`/projects/${r.project_id}/reports/${r.id}`}
                    className="block px-4 py-3 transition hover:bg-canvas"
                  >
                    <p className="text-sm font-bold">{r.title}</p>
                    <p className="line-clamp-1 text-xs text-ink-soft">
                      {r.summary} · {projectIndex.get(r.project_id)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {risks.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                Risks
              </h2>
              <div className="card divide-y divide-line">
                {risks.map((r) => (
                  <Link
                    key={r.id}
                    href={`/projects/${r.project_id}/risks`}
                    className="block px-4 py-3 transition hover:bg-canvas"
                  >
                    <p className="text-sm font-bold">{r.title}</p>
                    <p className="line-clamp-1 text-xs text-ink-soft">
                      {r.severity} · {r.status} · {projectIndex.get(r.project_id)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {knowledge.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
                Knowledge
              </h2>
              <div className="card divide-y divide-line">
                {knowledge.map((k) => (
                  <Link
                    key={k.id}
                    href={`/projects/${k.project_id}/knowledge`}
                    className="block px-4 py-3 transition hover:bg-canvas"
                  >
                    <p className="text-sm font-bold">{k.title}</p>
                    <p className="text-xs text-ink-soft">
                      {KNOWLEDGE_SECTION_LABELS[k.section]} ·{" "}
                      {projectIndex.get(k.project_id)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </>
  );
}
