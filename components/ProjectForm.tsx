import type { Project } from "@/lib/types";

export default function ProjectForm({
  action,
  project,
}: {
  action: (formData: FormData) => Promise<void>;
  project?: Project;
}) {
  return (
    <form action={action} className="card flex flex-col gap-4 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Project name</label>
          <input
            name="name"
            required
            defaultValue={project?.name}
            className="input"
            placeholder="AI Agent Customer Service"
          />
        </div>
        <div>
          <label className="label">Client</label>
          <input
            name="client_name"
            defaultValue={project?.client_name}
            className="input"
            placeholder="Acme Corp"
          />
        </div>
      </div>
      <div>
        <label className="label">Description</label>
        <textarea
          name="description"
          rows={3}
          defaultValue={project?.description}
          className="input"
          placeholder="What is being delivered and why."
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">Status</label>
          <select name="status" defaultValue={project?.status ?? "discovery"} className="input">
            <option value="discovery">Discovery</option>
            <option value="in_delivery">In delivery</option>
            <option value="on_hold">On hold</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div>
          <label className="label">Health</label>
          <select name="health" defaultValue={project?.health ?? "green"} className="input">
            <option value="green">Green — on track</option>
            <option value="amber">Amber — at risk</option>
            <option value="red">Red — off track</option>
          </select>
        </div>
        <div>
          <label className="label">Progress (%)</label>
          <input
            name="progress"
            type="number"
            min={0}
            max={100}
            defaultValue={project?.progress ?? 0}
            className="input"
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">Phase</label>
          <input
            name="phase"
            defaultValue={project?.phase}
            className="input"
            placeholder="Build · Sprint 4"
          />
        </div>
        <div>
          <label className="label">Start date</label>
          <input
            name="start_date"
            type="date"
            defaultValue={project?.start_date ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="label">Target end</label>
          <input
            name="target_end_date"
            type="date"
            defaultValue={project?.target_end_date ?? ""}
            className="input"
          />
        </div>
      </div>
      <div>
        <label className="label">Tags (comma separated)</label>
        <input
          name="tags"
          defaultValue={project?.tags.join(", ")}
          className="input"
          placeholder="ai-agents, rag, customer-service"
        />
      </div>
      <button className="btn-primary self-start">
        {project ? "Save changes" : "Create project"}
      </button>
    </form>
  );
}
