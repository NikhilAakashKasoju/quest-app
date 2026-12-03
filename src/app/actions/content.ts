"use server";

import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { content } from "@/db/schema";
import { audit } from "@/lib/audit";
import {
  type ConnectItem,
  connectSchema,
  safetySchema,
} from "@/lib/content";
import { requireAdmin } from "@/lib/session";
import { MAX_COVER_BYTES, uploadCover } from "@/lib/storage";
import { fieldErrors } from "@/lib/validation";
import type { FormState } from "./auth";

export async function publishSafety(doc: unknown): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = safetySchema.safeParse(doc);
  if (!parsed.success || JSON.stringify(parsed.data).length > 200_000) {
    return { message: "That content can't be saved." };
  }
  await db.transaction(async (tx) => {
    const values = {
      body: parsed.data,
      updatedBy: admin.id,
      updatedAt: new Date(),
    };
    await tx
      .insert(content)
      .values({ key: "safety", ...values })
      .onConflictDoUpdate({ target: content.key, set: values });
    await audit(tx, admin.id, "content.publish", "content", "safety");
  });
  revalidatePath("/safety");
  return { done: true, message: "Published." };
}

async function editConnect(
  adminId: string,
  action: string,
  edit: (items: ConnectItem[]) => ConnectItem[],
) {
  await db.transaction(async (tx) => {
    await tx
      .insert(content)
      .values({ key: "connect", body: { items: [] } })
      .onConflictDoNothing();
    // Locked, so two admins editing at once don't overwrite each other.
    const [row] = await tx
      .select({ body: content.body })
      .from(content)
      .where(sql`${content.key} = 'connect'`)
      .for("update");
    const parsed = connectSchema.safeParse(row.body);
    const items = edit(parsed.success ? parsed.data.items : []);
    await tx
      .update(content)
      .set({ body: { items }, updatedBy: adminId, updatedAt: new Date() })
      .where(sql`${content.key} = 'connect'`);
    await audit(tx, adminId, action, "content", "connect");
  });
  revalidatePath("/connect");
  revalidatePath("/admin/content");
}

const label = z.string().trim().min(1, "Enter a label.").max(60);
const url = z.url({ protocol: /^https$/, error: "Enter an https:// link." }).max(500);

const itemSchema = z.discriminatedUnion("kind", [
      z.object({
        kind: z.literal("instagram"),
        label,
        value: z
          .string()
          .trim()
          .transform((v) => v.replace(/^@/, ""))
          .pipe(z.string().regex(/^[\w.]{1,30}$/, "Enter an Instagram handle.")),
      }),
      z.object({
        kind: z.literal("whatsapp"),
        label,
        value: url.refine(
          (v) =>
            /^https:\/\/(chat\.whatsapp\.com|(www\.)?whatsapp\.com|wa\.me)\//.test(v),
          "Enter a WhatsApp link.",
        ),
      }),
      z.object({ kind: z.literal("link"), label, value: url }),
      z.object({ kind: z.literal("qr"), label }),
    ]);

const addressOf = (item: { kind: string; value: string }) =>
  item.kind === "instagram"
    ? `https://www.instagram.com/${item.value}/`
    : item.value;

export async function addConnectItem(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = itemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const input = parsed.data;

  let address: string;
  if (input.kind === "qr") {
    const file = formData.get("image");
    if (!(file instanceof File) || !file.size || file.size > MAX_COVER_BYTES) {
      return { errors: { image: "Choose an image under 3 MB." } };
    }
    try {
      const uploaded = await uploadCover(file);
      if (!uploaded) {
        return { errors: { image: "Choose a PNG, JPEG or WebP image." } };
      }
      address = uploaded;
    } catch {
      console.error("QR upload failed");
      return { errors: { image: "The image couldn't be uploaded." } };
    }
  } else {
    address = addressOf(input);
  }
  let full = false;
  await editConnect(admin.id, "content.connect_add", (items) => {
    full = items.length >= 30;
    if (full) return items;
    return [
      ...items,
      { id: randomUUID(), kind: input.kind, label: input.label, url: address },
    ];
  });
  return full
    ? { message: "There is room for 30 items. Remove one first." }
    : { done: true, message: "Added." };
}

export async function updateConnectItem(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = itemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const input = parsed.data;
  let found = false;
  await editConnect(admin.id, "content.connect_update", (items) =>
    items.map((item) => {
      // A QR image can be renamed; its type and picture stay.
      if (item.id !== id || item.kind !== input.kind) return item;
      found = true;
      return {
        ...item,
        label: input.label,
        ...(input.kind !== "qr" && { url: addressOf(input) }),
      };
    }),
  );
  return found
    ? { done: true, message: "Saved." }
    : { message: "That item was changed or removed. Reload the page." };
}

export async function removeConnectItem(id: string) {
  const admin = await requireAdmin();
  await editConnect(admin.id, "content.connect_remove", (items) =>
    items.filter((item) => item.id !== id),
  );
}

export async function moveConnectItem(id: string, step: -1 | 1) {
  const admin = await requireAdmin();
  const by = z.union([z.literal(-1), z.literal(1)]).parse(step);
  await editConnect(admin.id, "content.connect_order", (items) => {
    const from = items.findIndex((item) => item.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= items.length) return items;
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    return next;
  });
}
