import type { Health, ProjectStatus, Visibility } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/labels";

export function RagBadge({ rag, label }: { rag: Health; label?: string }) {
  const styles: Record<Health, string> = {
    green: "bg-rag-green-soft text-rag-green",
    amber: "bg-rag-amber-soft text-rag-amber",
    red: "bg-rag-red-soft text-rag-red",
  };
  const names: Record<Health, string> = {
    green: "On track",
    amber: "At risk",
    red: "Off track",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${styles[rag]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label ?? names[rag]}
    </span>
  );
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const styles: Record<ProjectStatus, string> = {
    discovery: "bg-sky-100 text-sky-800",
    in_delivery: "bg-accent-soft text-accent-strong",
    on_hold: "bg-zinc-200 text-zinc-700",
    completed: "bg-violet-100 text-violet-800",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${styles[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  return visibility === "client" ? (
    <span className="inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent-strong">
      Client visible
    </span>
  ) : (
    <span className="inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-600">
      Internal
    </span>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
      <div
        className="h-full rounded-full bg-accent transition-all"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <p className="text-sm font-bold">{title}</p>
      {hint ? <p className="max-w-sm text-sm text-ink-soft">{hint}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-bold text-canvas">
      {initials || "?"}
    </span>
  );
}
