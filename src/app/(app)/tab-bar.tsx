"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/home", label: "Home", icon: "M4 11 12 4l8 7v9h-5v-6H9v6H4Z" },
  { href: "/events", label: "Events", icon: "M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4" },
  { href: "/safety", label: "Safety", icon: "M12 3 20 6v6c0 4-3 7-8 9-5-2-8-5-8-9V6Z" },
  { href: "/connect", label: "Connect", icon: "M9 8a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM3 20c0-6 12-6 12 0M16 7a3 3 0 0 1 0 6M21 19c0-3-2-4-4-4" },
  { href: "/profile", label: "Profile", icon: "M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM4 21c0-8 16-8 16 0" },
];

export function TabBar({ style }: { style?: React.CSSProperties }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      style={style}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map((tab) => {
          const current = pathname.startsWith(tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-8 flex-col items-center justify-center gap-0.5 text-xs ${current ? "font-semibold text-[var(--c-text)]" : "text-muted"}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={tab.icon} />
                </svg>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
