import type { Prisma, PrismaClient } from "@prisma/client";

type AuditInput = {
  eventId?: string;
  actorId?: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  metadata?: Prisma.InputJsonValue;
};

export async function recordAdminAction(
  db: PrismaClient,
  input: AuditInput,
) {
  return db.adminActionLog.create({
    data: input,
  });
}
