import { createHash, randomBytes } from "node:crypto";

export const newToken = () => randomBytes(32).toString("base64url");

/** Tokens are high-entropy, so a fast hash is enough for storage. */
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
