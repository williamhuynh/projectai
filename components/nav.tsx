"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
            isActive(pathname, item.href)
              ? "bg-accent-soft text-accent-strong"
              : "text-ink-soft hover:bg-white hover:text-ink"
          }`}
        >
          <span className="[&_svg]:h-5 [&_svg]:w-5">{item.icon}</span>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function BottomTabs({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur md:hidden pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-md grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${
              isActive(pathname, item.href) ? "text-accent-strong" : "text-ink-soft"
            }`}
          >
            <span className="[&_svg]:h-5 [&_svg]:w-5">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
