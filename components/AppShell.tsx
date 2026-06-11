import Link from "next/link";
import { signOut } from "@/lib/actions";
import type { Profile } from "@/lib/types";
import { isInternal } from "@/lib/auth";
import { Avatar } from "@/components/ui";
import { BottomTabs, SidebarNav, type NavItem } from "@/components/nav";

const icons = {
  home: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 22V12h6v10" />
    </svg>
  ),
  projects: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18" />
      <path d="M9 4v16" />
    </svg>
  ),
  chat: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  admin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
};

export default function AppShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const items: NavItem[] = [
    { href: "/", label: "Home", icon: icons.home },
    { href: "/projects", label: "Projects", icon: icons.projects },
    { href: "/chat", label: "Ask AI", icon: icons.chat },
    { href: "/search", label: "Search", icon: icons.search },
  ];
  const sidebarItems: NavItem[] = isInternal(profile)
    ? [...items, ...(profile.role === "admin" ? [{ href: "/admin", label: "Admin", icon: icons.admin }] : [])]
    : items;

  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-canvas px-4 py-6 md:flex md:sticky md:top-0 md:h-dvh">
        <Link href="/" className="mb-8 flex items-center gap-2.5 px-2">
          <img src="/icons/icon.svg" alt="" className="h-9 w-9 rounded-xl" />
          <span className="text-lg font-extrabold tracking-tight">
            Delivery Hub
          </span>
        </Link>
        <SidebarNav items={sidebarItems} />
        <div className="mt-auto flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
          <Link
            href="/settings"
            className="flex min-w-0 flex-1 items-center gap-3"
            title="Settings"
          >
            <Avatar name={profile.full_name || profile.email} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">
                {profile.full_name || profile.email}
              </span>
              <span className="block truncate text-xs capitalize text-ink-soft">
                {profile.role}
              </span>
            </span>
          </Link>
          <form action={signOut}>
            <button
              className="text-ink-soft transition hover:text-rag-red"
              title="Sign out"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="m16 17 5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-canvas/95 px-4 py-3 backdrop-blur md:hidden pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link href="/" className="flex items-center gap-2">
          <img src="/icons/icon.svg" alt="" className="h-8 w-8 rounded-lg" />
          <span className="font-extrabold tracking-tight">Delivery Hub</span>
        </Link>
        <div className="flex items-center gap-3.5">
          {profile.role === "admin" ? (
            <Link href="/admin" className="text-ink-soft" title="Admin">
              <span className="[&_svg]:h-5 [&_svg]:w-5">{icons.admin}</span>
            </Link>
          ) : null}
          <Link href="/settings" className="text-ink-soft" title="Settings">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </Link>
          <form action={signOut}>
            <button className="text-ink-soft" title="Sign out">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="m16 17 5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
            </button>
          </form>
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>

      <BottomTabs items={items} />
    </div>
  );
}
