"use client";

import { useSyncExternalStore } from "react";
import { type Theme, THEME_KEY, THEMES } from "@/lib/theme";

const LABELS: Record<Theme, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};
const CHANGED = "quest-appearance-changed";

function read(): Theme {
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

function choose(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Kept until the app is closed.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function AppearanceSetting() {
  const current = useSyncExternalStore(subscribe, read, () => "system");
  return (
    <fieldset className="w-full">
      <legend className="mx-auto font-semibold">Appearance</legend>
      <div className="mt-1 grid grid-cols-3 gap-0.5 rounded-control bg-line p-0.5">
        {THEMES.map((theme) => (
          <label
            key={theme}
            className="flex min-h-6 cursor-pointer items-center justify-center rounded-control text-sm has-checked:bg-surface has-checked:font-semibold has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name="appearance"
              value={theme}
              checked={current === theme}
              onChange={() => choose(theme)}
              className="sr-only"
            />
            {LABELS[theme]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
