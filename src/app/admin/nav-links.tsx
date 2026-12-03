"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin", "Overview"],
  ["/admin/people", "People"],
  ["/admin/events", "Events"],
  ["/admin/teams", "Teams"],
  ["/admin/content", "Content"],
  ["/admin/alerts", "Alerts"],
  ["/admin/exports", "Exports"],
  ["/admin/audit", "Audit log"],
  ["/home", "Participant view"],
];

export function NavLinks() {
  const pathname = usePathname();
  return LINKS.map(([href, label]) => {
    const current =
      href === "/admin" ? pathname === href : pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={current ? "page" : undefined}
        className={`flex min-h-6 items-center whitespace-nowrap ${current ? "font-semibold underline underline-offset-4" : ""}`}
      >
        {label}
      </Link>
    );
  });
}
