"use client";

import { useState } from "react";
import { linkClass } from "./button-styles";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`${linkClass} text-sm`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard needs HTTPS; the code is on screen either way.
        }
      }}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
