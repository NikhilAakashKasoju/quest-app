import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { content } from "@/db/schema";

const href = z.string().max(2000).regex(/^(https?:\/\/|mailto:|tel:)/i);
const mark = z.union([
  z.object({ type: z.enum(["bold", "italic"]) }),
  z.object({ type: z.literal("link"), attrs: z.object({ href }) }),
]);

export type RichNode = {
  type:
    | "doc"
    | "paragraph"
    | "heading"
    | "bulletList"
    | "orderedList"
    | "listItem"
    | "hardBreak"
    | "text";
  attrs?: { level?: number };
  text?: string;
  marks?: z.infer<typeof mark>[];
  content?: RichNode[];
};

// Only these nodes and marks are kept; anything else is rejected.
const richNode: z.ZodType<RichNode> = z.lazy(() =>
  z.object({
    type: z.enum([
      "doc",
      "paragraph",
      "heading",
      "bulletList",
      "orderedList",
      "listItem",
      "hardBreak",
      "text",
    ]),
    attrs: z
      .object({ level: z.number().int().min(2).max(3).optional() })
      .optional()
      .nullable()
      .transform((v) => v ?? undefined),
    text: z.string().max(20_000).optional(),
    marks: z.array(mark).optional(),
    content: z.array(richNode).optional(),
  }),
);

export const safetySchema = richNode.refine((n) => n.type === "doc");

export const connectSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.uuid(),
        kind: z.enum(["instagram", "whatsapp", "link", "qr"]),
        label: z.string(),
        url: z.string(),
      }),
    )
    .max(30),
});
export type ConnectItem = z.infer<typeof connectSchema>["items"][number];

async function read(key: "safety" | "connect") {
  const [row] = await db.select().from(content).where(eq(content.key, key));
  return row;
}

export async function getSafety() {
  const row = await read("safety");
  const parsed = safetySchema.safeParse(row?.body);
  return row && parsed.success
    ? { doc: parsed.data, updatedAt: row.updatedAt }
    : null;
}

export async function getConnectItems(): Promise<ConnectItem[]> {
  const parsed = connectSchema.safeParse((await read("connect"))?.body);
  return parsed.success ? parsed.data.items : [];
}
