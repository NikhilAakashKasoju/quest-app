import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { Icon } from "@/components/admin/icon";
import { Avatar } from "@/components/admin/ui";
import { HexagonMark } from "@/components/hexagon-mark";
import { APP_NAME } from "@/lib/brand";
import { ROLE_NAMES } from "@/lib/people";
import { getCurrentUser } from "@/lib/session";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";

function Brand() {
  return (
    <Link href="/admin" className="flex min-h-5.5 items-center gap-1">
      <HexagonMark className="size-4 shrink-0" />
      <span className="font-display text-xl">{APP_NAME}</span>
      <span className="rounded-full bg-ink/8 px-1 py-0.5 text-xs font-medium">
        Admin
      </span>
    </Link>
  );
}

/** The pages check the role themselves; this only decides what to list. */
async function Navigation() {
  const user = await getCurrentUser();
  if (!user) return null;
  const item =
    "flex min-h-5.5 w-full cursor-pointer items-center gap-1 rounded-control px-1 text-sm hover:bg-ink/6";
  return (
    <>
      <NavLinks isSuper={user.role === "super_admin"} />
      <div className="mt-auto flex flex-col pt-2">
        <Link href="/home" className={item}>
          <Icon name="phone" />
          Participant view
        </Link>
        <form action={logout}>
          <button type="submit" className={item}>
            <Icon name="logout" />
            Log out
          </button>
        </form>
        <div className="mt-1 flex items-center gap-1 border-t border-line px-1 pt-2">
          <Avatar name={user.name} team={user.team?.slug} />
          <div className="min-w-0 text-sm">
            <p className="truncate font-medium">{user.name}</p>
            <p className="text-muted">{ROLE_NAMES[user.role]}</p>
          </div>
        </div>
      </div>
    </>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh bg-ink/3 lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-ink focus:p-1 focus:text-surface"
      >
        Skip to content
      </a>
      <div className="hidden lg:block">
        <nav
          aria-label="Admin"
          className="sticky top-0 flex h-dvh flex-col overflow-y-auto border-r border-line bg-surface p-2"
        >
          <Brand />
          <Suspense>
            <Navigation />
          </Suspense>
        </nav>
      </div>
      <header className="sticky top-0 z-20 border-b border-line bg-surface lg:hidden">
        <Suspense>
          <MobileMenu brand={<Brand />}>
            <Suspense>
              <Navigation />
            </Suspense>
          </MobileMenu>
        </Suspense>
      </header>
      <main
        id="main"
        className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-3 p-2 pb-8 md:p-4"
      >
        {children}
      </main>
    </div>
  );
}
