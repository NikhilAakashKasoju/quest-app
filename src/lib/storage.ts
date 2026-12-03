import { randomUUID } from "node:crypto";

export const COVER_BUCKET = "event-covers";
export const MAX_COVER_BYTES = 3 * 1024 * 1024;

export function storageRequest(path: string, init: RequestInit) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase storage is not configured");
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  // Only the older JWT keys may be sent as a bearer token.
  if (!key.startsWith("sb_")) headers.set("Authorization", `Bearer ${key}`);
  return fetch(`${url.replace(/\/$/, "")}/storage/v1/${path}`, {
    ...init,
    headers,
  });
}

/** The real type from the file's first bytes; the browser's claim is ignored. */
function imageType(bytes: Uint8Array) {
  const starts = (...signature: number[]) =>
    signature.every((b, i) => bytes[i] === b);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return { mime: "image/png", ext: "png" };
  if (starts(0xff, 0xd8, 0xff)) return { mime: "image/jpeg", ext: "jpg" };
  if (
    starts(0x52, 0x49, 0x46, 0x46) &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

/** Returns the public address, or null if it isn't a PNG, JPEG or WebP. */
export async function uploadCover(file: File): Promise<string | null> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return null;
  const name = `${randomUUID()}.${type.ext}`;
  const response = await storageRequest(`object/${COVER_BUCKET}/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": type.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
    body: bytes,
  });
  if (!response.ok) throw new Error(`Storage returned ${response.status}`);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${COVER_BUCKET}/${name}`;
}
