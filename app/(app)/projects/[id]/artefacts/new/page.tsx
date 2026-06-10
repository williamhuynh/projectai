import { redirect } from "next/navigation";
import { createArtefact } from "@/lib/actions";
import { getProfile, isInternal } from "@/lib/auth";
import { ARTEFACT_TYPE_LABELS } from "@/lib/labels";

export const metadata = { title: "Add artefact" };

export default async function NewArtefactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!isInternal(profile)) redirect(`/projects/${id}/artefacts`);

  return (
    <div className="mx-auto max-w-2xl">
      <form
        action={createArtefact.bind(null, id)}
        className="card flex flex-col gap-4 p-5"
      >
        <div>
          <label className="label">Title</label>
          <input name="title" required className="input" placeholder="Solution design v2" />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            name="description"
            rows={2}
            className="input"
            placeholder="What this artefact covers — used by search and the AI assistant."
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Type</label>
            <select name="type" className="input" defaultValue="other">
              {Object.entries(ARTEFACT_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Version</label>
            <input name="version" defaultValue="v1" className="input" />
          </div>
          <div>
            <label className="label">Visibility</label>
            <select name="visibility" className="input" defaultValue="internal">
              <option value="internal">Internal only</option>
              <option value="client">Client visible</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-dashed border-line bg-canvas p-4">
          <label className="label">Upload a file</label>
          <input name="file" type="file" className="block w-full text-sm" />
          <p className="mt-2 text-xs text-ink-soft">
            …or link to where it lives (SharePoint, Drive, Figma, Miro):
          </p>
          <input
            name="external_url"
            type="url"
            className="input mt-2"
            placeholder="https://…"
          />
        </div>

        <button className="btn-primary self-start">Add artefact</button>
      </form>
    </div>
  );
}
