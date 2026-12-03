"use client";

import { linkClass } from "@/components/button-styles";

export function FullScreenButton() {
  return (
    <button
      type="button"
      className={linkClass}
      onClick={() => {
        // Not supported on iPhone, where the page already fills the screen.
        document.documentElement.requestFullscreen?.().catch(() => {});
      }}
    >
      Full screen
    </button>
  );
}
