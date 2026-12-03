// Minimal service worker: makes the app installable and shows a plain message
// when a page is opened offline. Nothing is cached yet.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Quest App</title><body style="background:#F7F5F0;color:#12141C;font-family:system-ui,sans-serif;text-align:center;padding:40vh 24px 0"><p>You are offline. Reconnect and try again.</p></body></html>',
          { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    ),
  );
});
