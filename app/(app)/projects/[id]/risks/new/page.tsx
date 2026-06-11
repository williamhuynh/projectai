import { redirect } from "next/navigation";
import { createRisk } from "@/lib/actions";
import { getProfile, isInternal } from "@/lib/auth";

export const metadata = { title: "Raise risk" };

export default async function NewRiskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!isInternal(profile)) redirect(`/projects/${id}/risks`);

  return (
    <div className="mx-auto max-w-2xl">
      <form
        action={createRisk.bind(null, id)}
        className="card flex flex-col gap-4 p-5"
      >
        <div>
          <label className="label">Title</label>
          <input
            name="title"
            required
            className="input"
            placeholder="Client test environment delayed"
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            name="description"
            rows={3}
            className="input"
            placeholder="What the risk is and what it would impact."
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Severity</label>
            <select name="severity" className="input" defaultValue="medium">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label className="label">Likelihood</label>
            <select name="likelihood" className="input" defaultValue="medium">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="label">Owner</label>
            <input name="owner" className="input" placeholder="Who's on point" />
          </div>
        </div>
        <div>
          <label className="label">Mitigation</label>
          <textarea
            name="mitigation"
            rows={3}
            className="input"
            placeholder="What's being done about it."
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Status</label>
            <select name="status" className="input" defaultValue="open">
              <option value="open">Open</option>
              <option value="mitigating">Mitigating</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div>
            <label className="label">Visibility</label>
            <select name="visibility" className="input" defaultValue="internal">
              <option value="internal">Internal only</option>
              <option value="client">Client visible</option>
            </select>
          </div>
        </div>
        <button className="btn-primary self-start">Raise risk</button>
      </form>
    </div>
  );
}
