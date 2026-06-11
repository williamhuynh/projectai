import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";

const MODEL = "claude-opus-4-8";
const MAX_FILE_BYTES = 20 * 1024 * 1024; // Claude's PDF/document request ceiling
const MAX_TEXT_CHARS = 80_000;

const TEXT_EXTENSIONS = new Set([
  "txt", "md", "markdown", "csv", "tsv", "json", "yaml", "yml", "xml",
  "html", "log", "sql", "py", "js", "ts", "tsx", "java", "sh",
]);
const IMAGE_TYPES: Record<string, "image/png" | "image/jpeg" | "image/gif" | "image/webp"> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};

const DIGEST_SCHEMA = {
  type: "object" as const,
  properties: {
    summary: {
      type: "string",
      description: "2–3 sentence summary of what this document is and its key takeaways.",
    },
    content_text: {
      type: "string",
      description:
        "A faithful plain-text digest of the document for search indexing: headings, key facts, figures, decisions, requirements and names. Preserve specific terminology. Up to ~3000 words.",
    },
  },
  required: ["summary", "content_text"],
  additionalProperties: false,
};

function extension(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

async function digestWithClaude(
  content: Anthropic.ContentBlockParam[]
): Promise<{ summary: string; content_text: string } | null> {
  const anthropic = new Anthropic();
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 8192,
    output_config: {
      format: { type: "json_schema", schema: DIGEST_SCHEMA },
    },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") return null;
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") return null;
  return JSON.parse(text.text) as { summary: string; content_text: string };
}

// Reads an uploaded artefact file and writes back an AI summary plus extracted
// text, which feed full-text search and the chat assistant's read_artefact
// tool. Runs after the response via next/server `after()` — failures are
// swallowed (the artefact simply stays without a summary).
export async function ingestArtefact(artefactId: string): Promise<void> {
  try {
    if (!process.env.ANTHROPIC_API_KEY) return;
    const admin = createAdminClient();

    const { data: artefact } = await admin
      .from("artefacts")
      .select("id, title, file_path, file_name")
      .eq("id", artefactId)
      .single();
    if (!artefact?.file_path) return;

    const { data: blob, error } = await admin.storage
      .from("artefacts")
      .download(artefact.file_path);
    if (error || !blob || blob.size === 0 || blob.size > MAX_FILE_BYTES) return;

    const ext = extension(artefact.file_name ?? artefact.file_path);
    const intro = `This file ("${artefact.file_name ?? artefact.title}") is a project delivery artefact titled "${artefact.title}". Produce the digest described in the output schema.`;

    let result: { summary: string; content_text: string } | null = null;

    if (ext === "pdf") {
      const data = Buffer.from(await blob.arrayBuffer()).toString("base64");
      result = await digestWithClaude([
        {
          type: "document",
          source: { type: "base64", media_type: "application/pdf", data },
        },
        { type: "text", text: intro },
      ]);
    } else if (IMAGE_TYPES[ext]) {
      const data = Buffer.from(await blob.arrayBuffer()).toString("base64");
      result = await digestWithClaude([
        {
          type: "image",
          source: { type: "base64", media_type: IMAGE_TYPES[ext], data },
        },
        { type: "text", text: intro },
      ]);
    } else if (TEXT_EXTENSIONS.has(ext)) {
      const raw = (await blob.text()).slice(0, MAX_TEXT_CHARS);
      result = await digestWithClaude([
        { type: "text", text: `${intro}\n\n<file_contents>\n${raw}\n</file_contents>` },
      ]);
      // For plain text we keep the raw content for search; Claude provides the summary.
      if (result) result.content_text = raw;
    } else {
      return; // unsupported format (pptx/docx/xlsx…) — skipped silently
    }

    if (!result) return;
    await admin
      .from("artefacts")
      .update({
        ai_summary: result.summary.slice(0, 2000),
        content_text: result.content_text.slice(0, MAX_TEXT_CHARS),
      })
      .eq("id", artefactId);
  } catch (error) {
    console.error("artefact ingest failed", artefactId, error);
  }
}
