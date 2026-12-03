import { Suspense } from "react";
import { HexagonMark } from "@/components/hexagon-mark";
import { NavLinks } from "./nav-links";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-3 p-2 md:flex-row md:gap-4 md:p-3">
      <nav
        aria-label="Admin"
        className="flex items-center gap-2 overflow-x-auto md:w-20 md:shrink-0 md:flex-col md:items-start md:gap-0"
      >
        <HexagonMark className="size-5 shrink-0" />
        <Suspense>
          <NavLinks />
        </Suspense>
      </nav>
      <main className="flex min-w-0 flex-1 flex-col gap-3">{children}</main>
    </div>
  );
}
