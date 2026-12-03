// Creates the public bucket for event cover images. Safe to run twice.
import { config } from "dotenv";
import { COVER_BUCKET, MAX_COVER_BYTES, storageRequest } from "../src/lib/storage";

config({ path: ".env.local", quiet: true });

async function main() {
  const response = await storageRequest("bucket", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: COVER_BUCKET,
      name: COVER_BUCKET,
      public: true,
      file_size_limit: MAX_COVER_BYTES,
      allowed_mime_types: ["image/png", "image/jpeg", "image/webp"],
    }),
  });
  if (response.ok) return console.log("Bucket created.");
  const text = await response.text();
  if (/already exists|duplicate/i.test(text)) {
    return console.log("Bucket already exists.");
  }
  throw new Error(`Storage returned ${response.status}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Failed");
  process.exit(1);
});
