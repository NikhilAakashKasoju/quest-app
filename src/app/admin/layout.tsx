import Link from "next/link";
import { HexagonMark } from "@/components/hexagon-mark";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-3 p-2 md:flex-row md:gap-4 md:p-3">
      <nav
        aria-label="Admin"
        className="flex items-center gap-2 md:w-20 md:shrink-0 md:flex-col md:items-start"
      >
        <HexagonMark className="size-5" />
        <Link href="/admin/events" className="flex min-h-6 items-center font-semibold">
          Events
        </Link>
        <Link href="/home" className="flex min-h-6 items-center">
          Participant view
        </Link>
      </nav>
      <main className="flex min-w-0 flex-1 flex-col gap-3">{children}</main>
    </div>
  );
}
