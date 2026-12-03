"use client";

import { useId, useRef, useState } from "react";

/** Every panel stays mounted, so unsaved writing survives a switch. */
export function Tabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { title: string; content: React.ReactNode }[];
}) {
  const id = useId();
  const [current, setCurrent] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="flex gap-2 border-b border-line"
        onKeyDown={(event) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
          if (!step) return;
          const next = (current + step + tabs.length) % tabs.length;
          setCurrent(next);
          buttons.current[next]?.focus();
        }}
      >
        {tabs.map((tab, i) => (
          <button
            key={tab.title}
            ref={(element) => {
              buttons.current[i] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === current}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === current ? 0 : -1}
            onClick={() => setCurrent(i)}
            className={`-mb-px min-h-6 cursor-pointer border-b-2 px-0.5 ${i === current ? "border-ink font-medium" : "border-transparent text-muted hover:text-ink"}`}
          >
            {tab.title}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.title}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== current}
          className="pt-3"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
