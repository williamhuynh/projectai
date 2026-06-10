import { redirect } from "next/navigation";
import { createDecision } from "@/lib/actions";
import { getProfile, isInternal } from "@/lib/auth";

export const metadata = { title: "Log decision" };

export default async function NewDecisionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!isInternal(profile)) redirect(`/projects/${id}/decisions`);

  return (
    <div className="mx-auto max-w-2xl">
      <form
        action={createDecision.bind(null, id)}
        className="card flex flex-col gap-4 p-5"
      >
        <div>
          <label className="label">Title</label>
          <input
            name="title"
            required
            className="input"
            placeholder="Use Claude with tool-use for order lookups"
          />
        </div>
        <div>
          <label className="label">Decision</label>
          <textarea
            name="decision"
            rows={3}
            required
            className="input"
            placeholder="What was decided."
          />
        </div>
        <div>
          <label className="label">Rationale</label>
          <textarea
            name="rationale"
            rows={3}
            className="input"
            placeholder="Why this option won."
          />
        </div>
        <div>
          <label className="label">Alternatives considered</label>
          <textarea
            name="alternatives"
            rows={2}
            className="input"
            placeholder="What else was on the table and why it lost."
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Status</label>
            <select name="status" className="input" defaultValue="accepted">
              <option value="proposed">Proposed</option>
              <option value="accepted">Accepted</option>
              <option value="superseded">Superseded</option>
            </select>
          </div>
          <div>
            <label className="label">Decided on</label>
            <input name="decided_on" type="date" className="input" />
          </div>
          <div>
            <label className="label">Visibility</label>
            <select name="visibility" className="input" defaultValue="internal">
              <option value="internal">Internal only</option>
              <option value="client">Client visible</option>
            </select>
          </div>
        </div>
        <button className="btn-primary self-start">Log decision</button>
      </form>
    </div>
  );
}
