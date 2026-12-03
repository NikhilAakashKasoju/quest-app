"use client";

import { useEffect, useState } from "react";
import {
  removePushSubscription,
  savePushSubscription,
} from "@/app/actions/alerts";
import { linkClass } from "./button-styles";

type State = "checking" | "unsupported" | "off" | "on" | "blocked" | "failed";

function toBytes(base64url: string) {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

const TEXT: Record<State, string> = {
  checking: "Checking…",
  unsupported:
    "Not available in this browser. On iPhone, add Quest App to your home screen first.",
  off: "Off on this device.",
  on: "On for this device.",
  blocked: "Blocked in your browser's settings.",
  failed: "That didn't work. Please try again.",
};

export function PushSettings() {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    (async (): Promise<State> => {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window) ||
        !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      ) {
        return "unsupported";
      }
      if (Notification.permission === "denied") return "blocked";
      const registration = await navigator.serviceWorker.getRegistration();
      return (await registration?.pushManager.getSubscription()) ? "on" : "off";
    })().then(setState, () => setState("failed"));
  }, []);

  async function turnOn() {
    try {
      if ((await Notification.requestPermission()) !== "granted") {
        setState(Notification.permission === "denied" ? "blocked" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: toBytes(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
        ),
      });
      const { keys } = subscription.toJSON();
      const saved = await savePushSubscription({
        endpoint: subscription.endpoint,
        p256dh: keys?.p256dh ?? "",
        auth: keys?.auth ?? "",
      });
      if (!saved) await subscription.unsubscribe();
      setState(saved ? "on" : "failed");
    } catch {
      setState("failed");
    }
  }

  async function turnOff() {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await removePushSubscription(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setState("off");
    } catch {
      setState("failed");
    }
  }

  return (
    <section className="flex w-full flex-col items-center">
      <h2 className="font-semibold">Phone notifications</h2>
      <p role="status" className="text-sm text-muted">
        {TEXT[state]}
      </p>
      {(state === "off" || state === "failed") && (
        <button type="button" className={linkClass} onClick={turnOn}>
          Turn on
        </button>
      )}
      {state === "on" && (
        <button type="button" className={linkClass} onClick={turnOff}>
          Turn off
        </button>
      )}
    </section>
  );
}
