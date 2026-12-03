import { APP_NAME } from "./brand";

export async function sendPasswordResetEmail(to: string, token: string) {
  const appUrl = process.env.APP_URL;
  if (!appUrl) throw new Error("APP_URL is not set");
  // After the #, so the token is never sent to, or logged by, a server.
  const link = `${appUrl}/reset-password#${token}`;

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY and RESEND_FROM must be set");
    }
    console.log(`[development] Password reset link: ${link}`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM,
      to,
      subject: `Reset your ${APP_NAME} password`,
      text: `Open this link to set a new password:\n\n${link}\n\nIt works once and expires in 30 minutes. If you didn't ask for it, ignore this email.`,
    }),
  });
  if (!response.ok) throw new Error(`Resend returned ${response.status}`);
}
