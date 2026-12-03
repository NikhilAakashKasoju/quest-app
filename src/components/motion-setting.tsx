"use client";

import { useSyncExternalStore } from "react";
import { MOTION_KEY } from "@/lib/theme";

const CHANGED = "quest-motion-changed";

const read = () => document.documentElement.dataset.motion !== "off";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

function choose(on: boolean) {
  if (on) delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = "off";
  try {
    if (on) localStorage.removeItem(MOTION_KEY);
    else localStorage.setItem(MOTION_KEY, "off");
  } catch {
    // Kept until the app is closed.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function MotionSetting() {
  const current = useSyncExternalStore(subscribe, read, () => true);
  return (
    <fieldset className="w-full">
      <legend className="mx-auto font-semibold">Home animations</legend>
      <div className="mt-1 grid grid-cols-2 gap-0.5 rounded-control bg-line p-0.5">
        {[true, false].map((on) => (
          <label
            key={String(on)}
            className="flex min-h-6 cursor-pointer items-center justify-center rounded-control text-sm has-checked:bg-surface has-checked:font-semibold has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name="motion"
              checked={current === on}
              onChange={() => choose(on)}
              className="sr-only"
            />
            {on ? "On" : "Off"}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
