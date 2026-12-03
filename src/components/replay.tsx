"use client";

import { Fragment, type ReactNode, useEffect, useState } from "react";

/** Plays its content's entrance again when the app comes back into view. */
export function Replay({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState === "visible") setVisit((n) => n + 1);
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return <Fragment key={visit}>{children}</Fragment>;
}
