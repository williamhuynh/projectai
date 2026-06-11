import { timeAgo } from "@/lib/labels";

export type ActivityRow = {
  id: string;
  kind: string;
  summary: string;
  created_at: string;
  profiles?: { full_name: string | null } | null;
  projectName?: string;
};

const KIND_ICONS: Record<string, string> = {
  project_created: "M12 5v14M5 12h14",
  report_published: "M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z",
  report_created: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
  artefact_added:
    "M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2zM14 2v6h6",
  decision_logged: "m9 11 3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  knowledge_updated:
    "M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z",
  milestone_done: "M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3",
  risk_raised:
    "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3ZM12 9v4M12 17h.01",
};

export default function ActivityFeed({ items }: { items: ActivityRow[] }) {
  if (items.length === 0) {
    return <p className="px-4 py-6 text-sm text-ink-soft">No activity yet.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-3 px-4 py-3">
          <span className="mt-0.5 text-ink-soft">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={KIND_ICONS[item.kind] ?? "M12 2v20M2 12h20"} />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              <span className="font-bold">
                {item.profiles?.full_name || "Someone"}
              </span>{" "}
              {item.summary}
            </p>
            <p className="text-xs text-ink-soft">
              {item.projectName ? `${item.projectName} · ` : ""}
              {timeAgo(item.created_at)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
