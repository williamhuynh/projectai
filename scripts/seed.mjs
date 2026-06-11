// Seeds demo users and realistic demo data so the app looks alive on first
// deploy. Safe to re-run (skips users that already exist). Wipe demo projects
// from the Projects UI whenever you're done with them.
//
// Usage:
//   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed
// (or put both in .env.local — this script reads it automatically)

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";

// Minimal .env.local loader so the script works without extra deps.
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error(
    "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (env or .env.local)"
  );
  process.exit(1);
}

const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const USERS = [
  {
    email: "admin@deliveryhub.demo",
    password: "demo-admin-1234",
    full_name: "Avery Admin",
    role: "admin",
    organisation: "Your Company",
  },
  {
    email: "team@deliveryhub.demo",
    password: "demo-team-1234",
    full_name: "Taylor Team",
    role: "team",
    organisation: "Your Company",
  },
  {
    email: "client@deliveryhub.demo",
    password: "demo-client-1234",
    full_name: "Casey Client",
    role: "client",
    organisation: "Northwind Retail",
  },
];

async function ensureUser(u) {
  const { data, error } = await admin.auth.admin.createUser({
    email: u.email,
    password: u.password,
    email_confirm: true,
    user_metadata: {
      full_name: u.full_name,
      role: u.role,
      organisation: u.organisation,
    },
  });
  if (error) {
    if (/already/i.test(error.message)) {
      const { data: list } = await admin.auth.admin.listUsers();
      const existing = list.users.find((x) => x.email === u.email);
      if (existing) return existing.id;
    }
    throw new Error(`${u.email}: ${error.message}`);
  }
  return data.user.id;
}

async function main() {
  console.log("Creating demo users…");
  const ids = {};
  for (const u of USERS) {
    ids[u.role] = await ensureUser(u);
    console.log(`  ${u.email} (${u.role}) — password: ${u.password}`);
  }

  const { data: existing } = await admin
    .from("projects")
    .select("id")
    .eq("slug", "northwind-agent-demo");
  if (existing?.length) {
    console.log("Demo projects already seeded — nothing to do.");
    return;
  }

  console.log("Creating demo projects…");

  // ---- Project 1: in-flight AI agent delivery (client has access) ----
  const { data: p1 } = await admin
    .from("projects")
    .insert({
      name: "Customer Service AI Agent",
      slug: "northwind-agent-demo",
      client_name: "Northwind Retail",
      description:
        "An AI agent that resolves tier-1 customer service enquiries end-to-end — order status, returns and product questions — with seamless human handover for everything else. Target: 45% deflection within 3 months of launch.",
      status: "in_delivery",
      health: "amber",
      phase: "Build · Sprint 4 of 6",
      progress: 62,
      start_date: "2026-03-02",
      target_end_date: "2026-07-24",
      tags: ["ai-agents", "customer-service", "rag", "claude"],
      created_by: ids.admin,
    })
    .select("id")
    .single();

  // ---- Project 2: completed project (internal knowledge goldmine) ----
  const { data: p2 } = await admin
    .from("projects")
    .insert({
      name: "Policy Document RAG Assistant",
      slug: "meridian-rag-demo",
      client_name: "Meridian Insurance",
      description:
        "Internal assistant that lets underwriters query 12,000+ policy documents in natural language, with citations back to source clauses.",
      status: "completed",
      health: "green",
      phase: "Hypercare complete",
      progress: 100,
      start_date: "2025-09-15",
      target_end_date: "2026-01-30",
      tags: ["rag", "document-search", "insurance", "claude"],
      created_by: ids.admin,
    })
    .select("id")
    .single();

  // ---- Project 3: discovery phase ----
  const { data: p3 } = await admin
    .from("projects")
    .insert({
      name: "Finance Ops Agent Discovery",
      slug: "atlas-finance-demo",
      client_name: "Atlas Logistics",
      description:
        "Discovery engagement to identify and size agentic automation opportunities across accounts payable and month-end close.",
      status: "discovery",
      health: "green",
      phase: "Discovery · Week 2 of 4",
      progress: 30,
      start_date: "2026-05-26",
      target_end_date: "2026-06-26",
      tags: ["discovery", "finance-ops", "agents"],
      created_by: ids.admin,
    })
    .select("id")
    .single();

  console.log("Adding members…");
  await admin.from("project_members").insert([
    { project_id: p1.id, user_id: ids.admin, member_role: "lead" },
    { project_id: p1.id, user_id: ids.team, member_role: "member" },
    { project_id: p1.id, user_id: ids.client, member_role: "client" },
    { project_id: p2.id, user_id: ids.team, member_role: "lead" },
    { project_id: p3.id, user_id: ids.admin, member_role: "lead" },
  ]);

  console.log("Adding status reports…");
  await admin.from("status_reports").insert([
    {
      project_id: p1.id,
      title: "Weekly status — w/c 1 June",
      period: "1–5 June 2026",
      rag: "amber",
      summary:
        "Agent build is progressing well: order-status and returns flows are complete and passing evals at 92% resolution accuracy. We are amber overall due to a delay in the client's order-management API test environment, which puts the integration test window at risk.",
      highlights:
        "- Returns flow completed and demoed to ops team\n- Eval harness now runs nightly against 450 curated cases\n- Handover-to-human flow signed off by CS leadership",
      risks:
        "- OMS test environment delayed two weeks (owner: Northwind IT). Mitigation: built mocked integration layer so build continues\n- Peak-season freeze begins 1 Nov — launch must complete hypercare before then",
      next_steps:
        "- Start product-questions flow build\n- Agree go-live comms plan with CS leadership\n- Confirm revised OMS environment date by 12 June",
      published: true,
      created_by: ids.admin,
    },
    {
      project_id: p1.id,
      title: "Weekly status — w/c 8 June (draft)",
      period: "8–12 June 2026",
      rag: "amber",
      summary:
        "Draft in progress — product-questions flow underway; OMS environment date still unconfirmed.",
      highlights: "- Product-questions flow at 60%",
      risks: "- OMS environment date still unconfirmed",
      next_steps: "- Escalate OMS environment to steering committee if no date by Friday",
      published: false,
      created_by: ids.admin,
    },
    {
      project_id: p2.id,
      title: "Project closure report",
      period: "January 2026",
      rag: "green",
      summary:
        "Delivered to scope, two weeks early. Underwriter query success rate 89% at closure (target 80%); average lookup time down from 25 minutes to under 2. Handed over to client platform team with full runbook.",
      highlights:
        "- 12,400 documents ingested with table-aware chunking\n- Citations link to exact clause in source PDF\n- 240 underwriters onboarded",
      risks: "- None open at closure",
      next_steps: "- 6-month value review booked for July 2026",
      published: true,
      created_by: ids.team,
    },
  ]);

  console.log("Adding artefacts…");
  const { data: seededArtefacts } = await admin.from("artefacts").insert([
    {
      project_id: p1.id,
      title: "Solution design — Customer Service Agent",
      description:
        "End-to-end solution design: agent architecture, tool surface (order lookup, returns, product KB), guardrails, eval approach and human handover design.",
      type: "solution_design",
      external_url: "https://example.com/northwind/solution-design",
      visibility: "client",
      version: "v2.1",
      created_by: ids.admin,
    },
    {
      project_id: p1.id,
      title: "Steering pack — May",
      description: "Monthly steering committee pack: progress, burn, risks, decisions needed.",
      type: "presentation",
      external_url: "https://example.com/northwind/steerco-may",
      visibility: "client",
      version: "v1",
      created_by: ids.admin,
    },
    {
      project_id: p1.id,
      title: "Business requirements document",
      description:
        "Signed-off BRD covering the three launch flows (order status, returns, product questions), service-level targets and handover criteria.",
      type: "brd",
      external_url: "https://example.com/northwind/brd",
      visibility: "client",
      version: "v1.3",
      created_by: ids.team,
    },
    {
      project_id: p1.id,
      title: "Eval results — sprint 3",
      description:
        "Internal eval run: 450 cases, 92% resolution accuracy on completed flows, failure analysis by category.",
      type: "report",
      external_url: "https://example.com/northwind/evals-s3",
      visibility: "internal",
      version: "v1",
      created_by: ids.team,
    },
    {
      project_id: p2.id,
      title: "Architecture pack — RAG platform",
      description:
        "Reference architecture for the document RAG platform: ingestion pipeline, hybrid retrieval (BM25 + embeddings + reranker), citation pipeline, access control model.",
      type: "architecture",
      external_url: "https://example.com/meridian/architecture",
      visibility: "internal",
      version: "v3",
      created_by: ids.team,
    },
    {
      project_id: p2.id,
      title: "Final presentation — closure & value",
      description: "Closure deck with value metrics and lessons learned.",
      type: "presentation",
      external_url: "https://example.com/meridian/closure",
      visibility: "internal",
      version: "v1",
      created_by: ids.team,
    },
    {
      project_id: p3.id,
      title: "Discovery interview notes — AP team",
      description: "Synthesis of 8 interviews with the accounts payable team; pain points and automation candidates.",
      type: "other",
      external_url: "https://example.com/atlas/ap-interviews",
      visibility: "internal",
      version: "v1",
      created_by: ids.admin,
    },
  ]).select("id, title");

  // Simulate the AI ingestion output on one artefact so read_artefact and
  // content search have something to demo against.
  const archPack = (seededArtefacts ?? []).find(
    (a) => a.title === "Architecture pack — RAG platform"
  );
  if (archPack) {
    await admin
      .from("artefacts")
      .update({
        ai_summary:
          "Reference architecture for Meridian's policy-document RAG platform: a table-aware ingestion pipeline, hybrid BM25+embedding retrieval with cross-encoder reranking, a clause-level citation pipeline, and access control mirrored from the source document repository.",
        content_text: [
          "ARCHITECTURE PACK — RAG PLATFORM (v3)",
          "",
          "1. INGESTION PIPELINE",
          "- Source: SharePoint document libraries (12,400 policy documents, PDF)",
          "- Chunking: table-aware strategy; policies are ~60% tabular content. Tables serialised row-wise with header context.",
          "- Metadata extracted per chunk: policy type, underwriting year, region, product line.",
          "- Refresh: nightly delta sync; full re-index monthly.",
          "",
          "2. RETRIEVAL",
          "- Hybrid: BM25 (keyword) + embedding similarity, reciprocal rank fusion.",
          "- Cross-encoder reranker over top-50 fused candidates; top-8 passed to generation.",
          "- Measured on 200-question gold set: pure vector 71% answer accuracy; hybrid + rerank 89%.",
          "",
          "3. GENERATION",
          "- Claude with mandatory citation format [doc-id §clause].",
          "- Hard rule: no answer without at least one retrievable source — otherwise refuse and suggest reformulation.",
          "",
          "4. ACCESS CONTROL",
          "- Chunk-level ACLs mirrored from SharePoint permissions at index time; filter applied at retrieval, not post-generation.",
          "",
          "5. OPERATIONS",
          "- Eval harness in CI; regression gate at -2pp accuracy.",
          "- Cost: ~£0.04/query at launch volumes.",
        ].join("\n"),
      })
      .eq("id", archPack.id);
  }

  console.log("Adding milestones…");
  await admin.from("milestones").insert([
    { project_id: p1.id, title: "Discovery & design sign-off", due_date: "2026-03-27", status: "done" },
    { project_id: p1.id, title: "Order status flow live in test", due_date: "2026-04-24", status: "done" },
    { project_id: p1.id, title: "Returns flow live in test", due_date: "2026-05-29", status: "done" },
    { project_id: p1.id, title: "Product questions flow complete", due_date: "2026-06-19", status: "in_progress" },
    { project_id: p1.id, title: "End-to-end integration testing", due_date: "2026-07-03", status: "upcoming", description: "Depends on Northwind OMS test environment." },
    { project_id: p1.id, title: "Go-live & hypercare start", due_date: "2026-07-24", status: "upcoming" },
    { project_id: p3.id, title: "Stakeholder interviews complete", due_date: "2026-06-09", status: "done" },
    { project_id: p3.id, title: "Opportunity sizing workshop", due_date: "2026-06-17", status: "upcoming" },
    { project_id: p3.id, title: "Final recommendations report", due_date: "2026-06-26", status: "upcoming" },
  ]);

  console.log("Adding risks…");
  await admin.from("risks").insert([
    {
      project_id: p1.id,
      title: "OMS test environment delay",
      description:
        "Northwind's order-management test environment is two weeks late, compressing the integration test window before the peak-season freeze.",
      severity: "high",
      likelihood: "high",
      status: "mitigating",
      owner: "Northwind IT (escalated to steering)",
      mitigation:
        "Mocked OMS integration layer keeps build unblocked; integration test plan re-sequenced to start with returns service.",
      visibility: "client",
      created_by: ids.admin,
    },
    {
      project_id: p1.id,
      title: "Peak-season change freeze",
      description:
        "All production changes freeze from 1 November. If go-live slips past September, launch moves to January.",
      severity: "medium",
      likelihood: "medium",
      status: "open",
      owner: "Delivery lead",
      mitigation: "Hypercare planned to complete by mid-September, six weeks of buffer.",
      visibility: "client",
      created_by: ids.admin,
    },
    {
      project_id: p1.id,
      title: "Eval coverage of edge-case intents",
      description:
        "Long-tail intents (gift cards, international orders) are under-represented in the eval set; deflection quality unknown for ~8% of volume.",
      severity: "medium",
      likelihood: "high",
      status: "open",
      owner: "Taylor Team",
      mitigation: "Sampling 200 production transcripts from Northwind's current tooling to extend the gold set.",
      visibility: "internal",
      created_by: ids.team,
    },
  ]);

  console.log("Adding activity…");
  await admin.from("activity").insert([
    { project_id: p1.id, actor: ids.admin, kind: "report_published", summary: "published status report “Weekly status — w/c 1 June”", visibility: "client" },
    { project_id: p1.id, actor: ids.team, kind: "artefact_added", summary: "added artefact “Eval results — sprint 3”", visibility: "internal" },
    { project_id: p1.id, actor: ids.admin, kind: "milestone_done", summary: "completed milestone “Returns flow live in test”", visibility: "client" },
    { project_id: p1.id, actor: ids.admin, kind: "risk_raised", summary: "raised risk “OMS test environment delay”", visibility: "client" },
    { project_id: p2.id, actor: ids.team, kind: "knowledge_updated", summary: "added knowledge entry “Gold-set evals before building”", visibility: "internal" },
    { project_id: p3.id, actor: ids.admin, kind: "milestone_done", summary: "completed milestone “Stakeholder interviews complete”", visibility: "internal" },
  ]);

  console.log("Adding decisions…");
  await admin.from("decisions").insert([
    {
      project_id: p1.id,
      title: "Use Claude with tool-use rather than fine-tuning",
      decision:
        "The agent will use Claude with a curated tool surface (order lookup, returns API, product KB search) and prompt-based behaviour control. No fine-tuning in phase 1.",
      rationale:
        "Tool-use keeps behaviour auditable and updatable without retraining; Northwind's policies change seasonally. Evals showed prompt+tools hits accuracy targets.",
      alternatives:
        "Fine-tuned smaller model (rejected: slower iteration, policy churn); pure RAG chatbot without actions (rejected: can't actually resolve enquiries).",
      status: "accepted",
      decided_on: "2026-03-20",
      visibility: "client",
      created_by: ids.admin,
    },
    {
      project_id: p1.id,
      title: "Human handover threshold at 2 failed clarifications",
      decision:
        "The agent hands over to a human after two failed clarification attempts, or immediately on detection of distress/complaint language.",
      rationale:
        "CS leadership preference from workshop on 14 April: protect customer experience over deflection rate in phase 1.",
      alternatives: "Confidence-score-based handover (revisit in phase 2 with production data).",
      status: "accepted",
      decided_on: "2026-04-14",
      visibility: "client",
      created_by: ids.admin,
    },
    {
      project_id: p2.id,
      title: "Hybrid retrieval with reranker over pure vector search",
      decision:
        "Retrieval uses BM25 + embedding search combined, followed by a cross-encoder reranker, instead of pure vector search.",
      rationale:
        "Policy documents are dense with near-duplicate clauses; pure vector retrieval confused similar policies. Hybrid + rerank lifted answer accuracy from 71% to 89% on the gold set.",
      alternatives: "Pure vector search (rejected: accuracy); fine-tuned embedding model (deferred: marginal gain vs cost).",
      status: "accepted",
      decided_on: "2025-11-05",
      visibility: "internal",
      created_by: ids.team,
    },
  ]);

  console.log("Adding knowledge entries…");
  await admin.from("knowledge_entries").insert([
    {
      project_id: p1.id,
      section: "use_case",
      title: "Tier-1 customer service deflection",
      content:
        "Northwind receives ~38k tier-1 enquiries/month across chat and email. Three flows cover 70% of volume: order status (32%), returns (24%), product questions (14%). The agent resolves these end-to-end; everything else routes to humans with full conversation context attached. Success = 45% overall deflection at CSAT ≥ existing human baseline.",
      visibility: "client",
      updated_by: ids.admin,
    },
    {
      project_id: p1.id,
      section: "architecture",
      title: "Agent architecture overview",
      content:
        "Single orchestrator agent (Claude) with four tools: order_lookup (OMS REST API), returns_initiate (returns service), product_search (RAG over product KB), human_handover (Zendesk escalation with context). Guardrails: input classification before the agent, output policy check after, full conversation logging to the eval store. Nightly eval harness replays 450 curated cases and alerts on regression.",
      visibility: "client",
      updated_by: ids.admin,
    },
    {
      project_id: p1.id,
      section: "requirements",
      title: "Launch requirements summary",
      content:
        "R1: resolve the three launch flows end-to-end. R2: handover with full context in <5s. R3: never state order/refund details without a successful tool call. R4: PII redacted from logs. R5: all responses in brand voice (signed-off tone guide). Full detail in the BRD artefact v1.3.",
      visibility: "client",
      updated_by: ids.team,
    },
    {
      project_id: p1.id,
      section: "lessons_learned",
      title: "Mock integrations early",
      content:
        "Client test environments are the most common delivery blocker. Building the mocked OMS layer in sprint 1 meant the API delay cost us zero build time. Make this standard on every agent project.",
      visibility: "internal",
      updated_by: ids.admin,
    },
    {
      project_id: p2.id,
      section: "use_case",
      title: "Underwriter policy lookup",
      content:
        "Underwriters spent ~25 min/case finding precedent clauses across 12k policy documents. The assistant answers natural-language questions with citations to exact clauses. 240 users, 89% query success at closure.",
      visibility: "internal",
      updated_by: ids.team,
    },
    {
      project_id: p2.id,
      section: "solution",
      title: "RAG pipeline design",
      content:
        "Ingestion: table-aware chunking (policies are 60% tables), metadata extraction (policy type, year, region). Retrieval: hybrid BM25 + embeddings, cross-encoder rerank, top-8 to the model. Generation: Claude with mandatory citation format; answers without a retrievable source are refused. Access control mirrors the document repository's existing permissions.",
      visibility: "internal",
      updated_by: ids.team,
    },
    {
      project_id: p2.id,
      section: "lessons_learned",
      title: "Gold-set evals before building",
      content:
        "We built the 200-question gold set with the client in week 1, before any retrieval code. Every architecture decision (chunking, hybrid retrieval, reranker) was justified with a measured accuracy delta. This made the 'hybrid vs pure vector' conversation with the client trivial — bring numbers, not opinions.",
      visibility: "internal",
      updated_by: ids.team,
    },
    {
      project_id: p3.id,
      section: "use_case",
      title: "AP automation opportunity map (in progress)",
      content:
        "Initial sizing: invoice-to-PO matching exceptions (~1,100/month, 18 min each) is the leading agent candidate. Month-end accrual journal prep second. Final report due end of discovery.",
      visibility: "internal",
      updated_by: ids.admin,
    },
  ]);

  console.log("\nDone. Sign in with:");
  for (const u of USERS) {
    console.log(`  ${u.role.padEnd(6)} ${u.email} / ${u.password}`);
  }
  console.log(
    "\nNote: the client login only sees the Northwind project — published reports and client-visible content."
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
