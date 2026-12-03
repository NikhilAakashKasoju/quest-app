import { Suspense } from "react";
import { TabBar } from "./tab-bar";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-3 px-2 pt-3 pb-12 text-center">
        {children}
      </main>
      <Suspense>
        <TabBar />
      </Suspense>
    </div>
  );
}
