/**
 * Tells open apps that alerts changed. The message carries no content: each app
 * then asks the server, which checks who may see what.
 */
export async function broadcastAlertsChanged() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured");
  const response = await fetch(
    `${url.replace(/\/$/, "")}/realtime/v1/api/broadcast`,
    {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        // Only the older JWT keys may be sent as a bearer token.
        ...(key.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` }),
      },
      body: JSON.stringify({
        messages: [{ topic: "alerts", event: "changed", payload: {} }],
      }),
    },
  );
  if (!response.ok) throw new Error(`Realtime returned ${response.status}`);
}
