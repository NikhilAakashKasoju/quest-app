"use client";

import { useState } from "react";
import { Icon } from "./admin/icon";
import { secondaryClass } from "./button-styles";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={secondaryClass}
      aria-label={`Copy ${text}`}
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
      <Icon name={copied ? "check" : "copy"} className="size-2" />
      <span role="status">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
