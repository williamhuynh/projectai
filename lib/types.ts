export type AppRole = "admin" | "team" | "client";
export type Health = "green" | "amber" | "red";
export type ProjectStatus = "discovery" | "in_delivery" | "on_hold" | "completed";
export type Visibility = "internal" | "client";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  organisation: string;
};

export type Project = {
  id: string;
  name: string;
  slug: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  health: Health;
  phase: string;
  progress: number;
  start_date: string | null;
  target_end_date: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type StatusReport = {
  id: string;
  project_id: string;
  title: string;
  period: string;
  rag: Health;
  summary: string;
  highlights: string;
  risks: string;
  next_steps: string;
  published: boolean;
  created_at: string;
};

export type ArtefactType =
  | "presentation"
  | "update_pack"
  | "brd"
  | "solution_design"
  | "architecture"
  | "contract"
  | "report"
  | "data"
  | "other";

export type Artefact = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  type: ArtefactType;
  file_path: string | null;
  file_name: string | null;
  external_url: string | null;
  visibility: Visibility;
  version: string;
  content_text: string | null;
  ai_summary: string | null;
  created_at: string;
};

export type Milestone = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  due_date: string | null;
  status: "upcoming" | "in_progress" | "done" | "slipped";
  visibility: Visibility;
  created_at: string;
};

export type Risk = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  likelihood: "low" | "medium" | "high";
  status: "open" | "mitigating" | "closed";
  owner: string;
  mitigation: string;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
};

export type Activity = {
  id: string;
  project_id: string;
  actor: string | null;
  kind: string;
  summary: string;
  visibility: Visibility;
  created_at: string;
};

export type Decision = {
  id: string;
  project_id: string;
  title: string;
  decision: string;
  rationale: string;
  alternatives: string;
  status: "proposed" | "accepted" | "superseded";
  decided_on: string;
  visibility: Visibility;
  created_at: string;
};

export type KnowledgeSection =
  | "use_case"
  | "requirements"
  | "solution"
  | "architecture"
  | "integrations"
  | "lessons_learned"
  | "links"
  | "other";

export type KnowledgeEntry = {
  id: string;
  project_id: string;
  section: KnowledgeSection;
  title: string;
  content: string;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
};

export type Conversation = {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};
