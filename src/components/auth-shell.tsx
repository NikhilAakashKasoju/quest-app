import { HexagonMark } from "./hexagon-mark";

/** Centered layout shared by the account pages. */
export function AuthShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-3 py-6">
      <HexagonMark className="size-9" />
      <h1 className="text-center font-display text-3xl">{title}</h1>
      {children}
    </main>
  );
}
