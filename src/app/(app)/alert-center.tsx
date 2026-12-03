"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dismissAlert, markAlertsSeen } from "@/app/actions/alerts";
import { HexagonMark } from "@/components/hexagon-mark";
import { APP_NAME } from "@/lib/brand";
import type { UserAlert } from "@/lib/alerts";

/** The app name, the bell, and a banner for each alert until it is dismissed. */
export function AlertCenter() {
  const [alerts, setAlerts] = useState<UserAlert[]>([]);

  useEffect(() => {
    let stopped = false;
    let close: (() => void) | undefined;

    async function load() {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/alerts");
        if (!response.ok || stopped) return;
        const list: UserAlert[] = await response.json();
        setAlerts(list);
        const unseen = list.filter((a) => !a.read).map((a) => a.id);
        if (unseen.length) await markAlertsSeen(unseen);
      } catch {
        // Offline; the next check will catch up.
      }
    }

    load();
    // A fallback for when the live connection isn't available.
    const timer = setInterval(load, 30_000);
    document.addEventListener("visibilitychange", load);

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      import("@supabase/supabase-js")
        .then(({ createClient }) => {
          if (stopped) return;
          const supabase = createClient(url, key, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          supabase
            .channel("alerts")
            .on("broadcast", { event: "changed" }, () => {
              // Spread out, so every app doesn't ask at the same moment.
              setTimeout(load, Math.random() * 1500);
            })
            .subscribe();
          close = () => void supabase.removeAllChannels();
        })
        .catch(() => {});
    }
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      close?.();
    };
  }, []);

  const open = alerts
    .filter((a) => !a.dismissed)
    .sort((a, b) => Number(b.priority === "urgent") - Number(a.priority === "urgent"))
    .slice(0, 3);
  const waiting = alerts.filter((a) => !a.dismissed).length;

  function dismiss(id: string) {
    setAlerts((list) =>
      list.map((a) => (a.id === id ? { ...a, dismissed: true } : a)),
    );
    dismissAlert(id).catch(() => {
      // Shown again on the next check if it wasn't saved.
    });
  }

  return (
    <header className="mx-auto w-full max-w-md px-2">
      <div className="flex items-center justify-between">
        <Link href="/home" className="flex min-h-6 items-center gap-1">
          <HexagonMark className="size-4" />
          <span className="font-display text-xl">{APP_NAME}</span>
        </Link>
        <Link
          href="/alerts"
          aria-label={waiting ? `Alerts, ${waiting} open` : "Alerts"}
          className="tabular -mr-1.5 flex min-h-6 min-w-6 items-center justify-center gap-0.5"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 10a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7ZM10 20h4" />
          </svg>
          {waiting > 0 && waiting}
        </Link>
      </div>
      <aside aria-label="Alerts" className="flex flex-col gap-1">
        {open.map((alert) => {
          const urgent = alert.priority === "urgent";
          return (
            <section
              key={alert.id}
              role={urgent ? "alert" : "status"}
              className={`rounded-card border p-2 text-center ${urgent ? "border-transparent bg-urgent text-urgent-on" : "border-muted"}`}
            >
              <h2 className="font-semibold">
                {urgent && "Urgent: "}
                {alert.title}
              </h2>
              <p className="break-words whitespace-pre-line">{alert.body}</p>
              <button
                type="button"
                className="min-h-6 cursor-pointer px-2 underline underline-offset-4"
                onClick={() => dismiss(alert.id)}
              >
                {urgent ? "Got it" : "Dismiss"}
              </button>
            </section>
          );
        })}
      </aside>
    </header>
  );
}
