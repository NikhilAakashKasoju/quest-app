"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/admin/icon";

export function MobileMenu({
  brand,
  children,
}: {
  brand: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Open for one page only, so following a link closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  return (
    <>
      <div className="flex items-center justify-between px-2 py-0.5">
        {brand}
        <button
          type="button"
          aria-expanded={open}
          aria-controls="admin-menu"
          onClick={() => setOpenOn(open ? null : pathname)}
          className="inline-flex min-h-6 cursor-pointer items-center gap-0.5 text-sm font-medium"
        >
          <Icon name="menu" />
          Menu
        </button>
      </div>
      <nav
        id="admin-menu"
        aria-label="Admin"
        hidden={!open}
        onKeyDown={(event) => event.key === "Escape" && setOpenOn(null)}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpenOn(null);
        }}
        className="max-h-[calc(100dvh-3.5rem)] flex-col overflow-y-auto border-t border-line p-2 not-[[hidden]]:flex"
      >
        {children}
      </nav>
    </>
  );
}
