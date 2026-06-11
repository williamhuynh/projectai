"use client";

import { useState } from "react";

type Draft = {
  title: string;
  period: string;
  rag: "green" | "amber" | "red";
  summary: string;
  highlights: string;
  risks: string;
  next_steps: string;
};

const EMPTY: Draft = {
  title: "",
  period: "",
  rag: "green",
  summary: "",
  highlights: "",
  risks: "",
  next_steps: "",
};

export default function ReportForm({
  projectId,
  action,
}: {
  projectId: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  async function draftWithAI() {
    setDrafting(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/draft-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Drafting failed");
      setDraft(data as Draft);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Drafting failed");
    } finally {
      setDrafting(false);
    }
  }

  return (
    <form action={action} className="card flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-accent-soft px-4 py-3">
        <div>
          <p className="text-sm font-extrabold text-accent-strong">
            Draft with AI
          </p>
          <p className="text-xs text-accent-strong/80">
            Builds a first draft from recent activity, milestones, risks and
            your last report. Review before publishing.
          </p>
        </div>
        <button
          type="button"
          onClick={draftWithAI}
          disabled={drafting}
          className="btn-primary shrink-0"
        >
          {drafting ? "Drafting…" : "Draft"}
        </button>
      </div>
      {error ? (
        <p className="rounded-xl bg-rag-red-soft px-3.5 py-2.5 text-sm font-semibold text-rag-red">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Title</label>
          <input
            name="title"
            required
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            className="input"
            placeholder="Weekly status — w/c 9 June"
          />
        </div>
        <div>
          <label className="label">Period</label>
          <input
            name="period"
            value={draft.period}
            onChange={(e) => set("period", e.target.value)}
            className="input"
            placeholder="9–13 June 2026"
          />
        </div>
      </div>
      <div>
        <label className="label">Overall RAG</label>
        <select
          name="rag"
          value={draft.rag}
          onChange={(e) => set("rag", e.target.value as Draft["rag"])}
          className="input"
        >
          <option value="green">Green — on track</option>
          <option value="amber">Amber — at risk</option>
          <option value="red">Red — off track</option>
        </select>
      </div>
      <div>
        <label className="label">Summary</label>
        <textarea
          name="summary"
          rows={3}
          required
          value={draft.summary}
          onChange={(e) => set("summary", e.target.value)}
          className="input"
          placeholder="One-paragraph summary of where the project is."
        />
      </div>
      <div>
        <label className="label">Highlights / progress this period</label>
        <textarea
          name="highlights"
          rows={4}
          value={draft.highlights}
          onChange={(e) => set("highlights", e.target.value)}
          className="input"
          placeholder={"- Completed X\n- Demoed Y"}
        />
      </div>
      <div>
        <label className="label">Risks & issues</label>
        <textarea
          name="risks"
          rows={3}
          value={draft.risks}
          onChange={(e) => set("risks", e.target.value)}
          className="input"
          placeholder="- Risk and mitigation"
        />
      </div>
      <div>
        <label className="label">Next steps</label>
        <textarea
          name="next_steps"
          rows={3}
          value={draft.next_steps}
          onChange={(e) => set("next_steps", e.target.value)}
          className="input"
          placeholder="- What happens next period"
        />
      </div>
      <label className="flex items-center gap-2.5 text-sm font-bold">
        <input
          type="checkbox"
          name="published"
          className="h-4 w-4 accent-[#0f766e]"
        />
        Publish immediately (visible to the client)
      </label>
      <button className="btn-primary self-start">Save report</button>
    </form>
  );
}
