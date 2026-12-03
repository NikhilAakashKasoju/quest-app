import { createHmac } from "node:crypto";

export function hashAadhaar(aadhaar: string): string {
  const secret = process.env.ID_HASH_SECRET;
  if (!secret) throw new Error("ID_HASH_SECRET is not set");
  return createHmac("sha256", secret).update(aadhaar).digest("hex");
}
