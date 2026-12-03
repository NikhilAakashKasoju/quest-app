"use client";

import { useEffect, useRef, useState } from "react";
import { inputClass } from "@/components/button-styles";

/** Filters the list rows inside it while typing. */
export function FindRows({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  // After every render, so rows that arrive later are filtered too.
  useEffect(() => {
    const wanted = query.trim().toLowerCase();
    list.current?.querySelectorAll<HTMLElement>("[data-find]").forEach((row) => {
      row.hidden = !(row.dataset.find ?? "").toLowerCase().includes(wanted);
    });
  });
  return (
    <>
      <div className="border-b border-line p-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={label}
          aria-label={label}
          className={inputClass}
        />
      </div>
      <div ref={list}>{children}</div>
    </>
  );
}
