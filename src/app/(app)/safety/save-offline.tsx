"use client";

import { useEffect } from "react";

/** Keeps this page, and the files it needs, for reading offline. */
export function SaveOffline() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("caches" in window)) return;
    (async () => {
      const cache = await caches.open("quest-offline-v1");
      const page = await fetch("/safety");
      // Not a login page that replaced it.
      if (page.ok && !page.redirected) await cache.put("/safety", page);
      const files = performance
        .getEntriesByType("resource")
        .map((entry) => entry.name)
        .filter((name) =>
          name.startsWith(`${window.location.origin}/_next/static/`),
        );
      await Promise.allSettled(
        files.map(async (file) => {
          if (!(await cache.match(file))) await cache.add(file);
        }),
      );
    })().catch(() => {});
  }, []);
  return null;
}
