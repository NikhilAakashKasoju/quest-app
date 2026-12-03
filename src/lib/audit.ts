import type { db } from "@/db";
import { auditLog } from "@/db/schema";

export function audit(
  executor: Pick<typeof db, "insert">,
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  details?: Record<string, unknown>,
) {
  return executor
    .insert(auditLog)
    .values({ actorId, action, targetType, targetId, details });
}
