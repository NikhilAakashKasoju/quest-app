// Offline Safety page, phone notifications, and an offline message elsewhere.

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

const OFFLINE =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Quest App</title><body style="background:#F7F5F0;color:#12141C;font-family:system-ui,sans-serif;text-align:center;padding:40vh 24px 0"><p>You are offline. Reconnect and try again.</p><p><a href="/safety" style="color:inherit">Safety &amp; Protocols</a></p></body></html>';

async function offlinePage(url) {
  if (url.pathname === "/safety") {
    const saved = await caches.match("/safety");
    if (saved) return saved;
  }
  return new Response(OFFLINE, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => offlinePage(url)));
  } else if (url.pathname.startsWith("/_next/static/")) {
    // Online first; the saved copy is only for when there is no connection.
    event.respondWith(
      fetch(request).catch(
        async () => (await caches.match(request)) ?? Response.error(),
      ),
    );
  }
});

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // Shown with the default text.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "Quest App", {
      body: message.body || "You have a new alert.",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((list) => {
      const open = list[0];
      return open
        ? open.focus().then((client) => client.navigate("/alerts"))
        : self.clients.openWindow("/alerts");
    }),
  );
});
