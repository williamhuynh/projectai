import type { ArtefactType, KnowledgeSection, ProjectStatus } from "./types";

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  discovery: "Discovery",
  in_delivery: "In delivery",
  on_hold: "On hold",
  completed: "Completed",
};

export const ARTEFACT_TYPE_LABELS: Record<ArtefactType, string> = {
  presentation: "Presentation",
  update_pack: "Update pack",
  brd: "Business requirements",
  solution_design: "Solution design",
  architecture: "Architecture",
  contract: "Contract / SOW",
  report: "Report",
  data: "Data",
  other: "Other",
};

export const KNOWLEDGE_SECTION_LABELS: Record<KnowledgeSection, string> = {
  use_case: "Use case",
  requirements: "Requirements",
  solution: "Solution",
  architecture: "Architecture",
  integrations: "Integrations",
  lessons_learned: "Lessons learned",
  links: "Key links",
  other: "Other",
};

export const MILESTONE_STATUS_LABELS: Record<
  "upcoming" | "in_progress" | "done" | "slipped",
  string
> = {
  upcoming: "Upcoming",
  in_progress: "In progress",
  done: "Done",
  slipped: "Slipped",
};

export const RISK_SEVERITY_LABELS: Record<
  "low" | "medium" | "high" | "critical",
  string
> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function timeAgo(value: string): string {
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}
