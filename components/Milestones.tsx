import { createMilestone, deleteMilestone, setMilestoneStatus } from "@/lib/actions";
import { formatDate } from "@/lib/labels";
import type { Milestone } from "@/lib/types";

const STATUS_DOT: Record<Milestone["status"], string> = {
  upcoming: "border-2 border-line bg-surface",
  in_progress: "border-2 border-accent bg-accent-soft",
  done: "bg-rag-green",
  slipped: "bg-rag-red",
};

export default function Milestones({
  projectId,
  milestones,
  internal,
}: {
  projectId: string;
  milestones: Milestone[];
  internal: boolean;
}) {
  const overdue = (m: Milestone) =>
    m.status !== "done" &&
    m.due_date !== null &&
    new Date(m.due_date) < new Date(new Date().toDateString());

  return (
    <section className="card p-5">
      <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
        Milestones
      </h2>
      {milestones.length === 0 ? (
        <p className="text-sm text-ink-soft">
          {internal
            ? "Add milestones to give everyone a roadmap."
            : "No milestones published yet."}
        </p>
      ) : (
        <ol className="relative flex flex-col gap-0">
          {milestones.map((m, i) => (
            <li key={m.id} className="relative flex gap-3 pb-4 last:pb-0">
              {/* timeline rail */}
              {i < milestones.length - 1 ? (
                <span className="absolute left-[7px] top-5 h-full w-0.5 bg-line" />
              ) : null}
              <span
                className={`relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full ${STATUS_DOT[m.status]}`}
              />
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-bold ${
                    m.status === "done" ? "text-ink-soft line-through" : ""
                  }`}
                >
                  {m.title}
                </p>
                <p
                  className={`text-xs ${
                    overdue(m) ? "font-bold text-rag-red" : "text-ink-soft"
                  }`}
                >
                  {m.due_date ? `Due ${formatDate(m.due_date)}` : "No date"}
                  {m.status === "slipped" ? " · slipped" : ""}
                  {overdue(m) ? " · overdue" : ""}
                </p>
                {m.description ? (
                  <p className="mt-0.5 text-xs text-ink-soft">{m.description}</p>
                ) : null}
              </div>
              {internal ? (
                <span className="flex shrink-0 items-start gap-2 pt-0.5">
                  <form
                    action={setMilestoneStatus.bind(null, m.id, projectId)}
                    className="flex items-center gap-1"
                  >
                    <select
                      name="status"
                      defaultValue={m.status}
                      className="rounded-lg border border-line bg-surface px-1.5 py-0.5 text-[11px] font-bold"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="in_progress">In progress</option>
                      <option value="done">Done</option>
                      <option value="slipped">Slipped</option>
                    </select>
                    <button className="text-[11px] font-bold text-accent hover:underline">
                      Save
                    </button>
                  </form>
                  <form action={deleteMilestone.bind(null, m.id, projectId)}>
                    <button
                      className="text-xs font-bold text-ink-soft hover:text-rag-red"
                      title="Delete"
                    >
                      ✕
                    </button>
                  </form>
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      )}

      {internal ? (
        <form
          action={createMilestone.bind(null, projectId)}
          className="mt-4 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row"
        >
          <input
            name="title"
            required
            className="input flex-1"
            placeholder="New milestone…"
          />
          <input name="due_date" type="date" className="input sm:w-40" />
          <button className="btn-primary shrink-0">Add</button>
        </form>
      ) : null}
    </section>
  );
}
