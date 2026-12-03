import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";
import { teamStyle } from "@/lib/team-style";
import { AlertCenter } from "./alert-center";
import { TabBar } from "./tab-bar";

async function TeamTabBar() {
  const user = await getCurrentUser();
  return <TabBar style={teamStyle(user?.team?.slug)} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AlertCenter />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-3 px-2 pt-1 pb-12 text-center">
        {children}
      </main>
      <Suspense>
        <TeamTabBar />
      </Suspense>
    </div>
  );
}
