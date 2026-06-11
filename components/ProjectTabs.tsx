"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { segment: "", label: "Overview" },
  { segment: "reports", label: "Reports" },
  { segment: "artefacts", label: "Artefacts" },
  { segment: "decisions", label: "Decisions" },
  { segment: "risks", label: "Risks" },
  { segment: "knowledge", label: "Knowledge" },
];

export default function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const base = `/projects/${projectId}`;

  return (
    <div className="-mx-4 mb-6 overflow-x-auto px-4 md:mx-0 md:px-0">
      <div className="flex w-max gap-1 rounded-xl border border-line bg-surface p-1">
        {TABS.map((tab) => {
          const href = tab.segment ? `${base}/${tab.segment}` : base;
          const active = tab.segment
            ? pathname.startsWith(href)
            : pathname === base || pathname === `${base}/edit`;
          return (
            <Link
              key={tab.segment}
              href={href}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-bold transition ${
                active
                  ? "bg-ink text-canvas"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
