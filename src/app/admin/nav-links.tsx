"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/admin/icon";

type Item = [href: string, label: string, icon: IconName];

const GROUPS: [title: string, items: Item[]][] = [
  ["", [["/admin", "Overview", "overview"]]],
  [
    "Community",
    [
      ["/admin/people", "People", "people"],
      ["/admin/teams", "Teams", "teams"],
    ],
  ],
  [
    "Programme",
    [
      ["/admin/events", "Events", "events"],
      ["/admin/alerts", "Alerts", "alerts"],
      ["/admin/content", "Content", "content"],
    ],
  ],
  [
    "Records",
    [
      ["/admin/exports", "Exports", "exports"],
      ["/admin/audit", "Audit log", "audit"],
    ],
  ],
];

export function NavLinks({ isSuper }: { isSuper: boolean }) {
  const pathname = usePathname();
  return (
    <div className="mt-2 flex flex-col gap-2">
      {GROUPS.map(([title, items]) => (
        <div key={title}>
          {title && (
            <p className="px-1 pb-0.5 text-xs font-medium text-muted">{title}</p>
          )}
          <ul className="flex flex-col gap-0.5">
            {items.map(([href, label, icon]) => {
              // Only a super admin can open the audit log.
              if (href === "/admin/audit" && !isSuper) return null;
              const current =
                href === "/admin"
                  ? pathname === href
                  : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? "page" : undefined}
                    className={`flex min-h-5.5 items-center gap-1 rounded-control px-1 text-sm transition-colors ${current ? "bg-ink font-medium text-surface" : "hover:bg-ink/6"}`}
                  >
                    <Icon name={icon} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
