"use client";

import { useEffect, useState } from "react";
import { linkClass } from "./button-styles";

type InstallEvent = Event & { prompt: () => Promise<unknown> };
const KEY = "quest-install-dismissed";

/** A short "Add to Home Screen" hint, until installed or dismissed. */
export function InstallPrompt() {
  const [ios, setIos] = useState(false);
  const [install, setInstall] = useState<InstallEvent>();

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
    } catch {
      return;
    }
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const timer = setTimeout(
      () => setIos(/iPhone|iPad/.test(navigator.userAgent)),
      0,
    );
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, []);

  if (!ios && !install) return null;

  function dismiss() {
    setIos(false);
    setInstall(undefined);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // Shown again next time.
    }
  }

  return (
    <section className="w-full rounded-card border border-muted p-2">
      <h2 className="font-semibold">Add Quest App to your home screen</h2>
      <p className="text-sm">
        {ios
          ? "In Safari, tap Share, then Add to Home Screen. Alerts can then reach your phone."
          : "Open it like an app and get alerts on your phone."}
      </p>
      {install && (
        <button
          type="button"
          className={`${linkClass} px-2`}
          onClick={() => install.prompt().then(dismiss, dismiss)}
        >
          Add
        </button>
      )}
      <button type="button" className={`${linkClass} px-2`} onClick={dismiss}>
        Not now
      </button>
    </section>
  );
}
