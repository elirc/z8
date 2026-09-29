import { db } from "@/lib/db";
import { assertPermission } from "@/modules/auth/permissions";
import type { ActorContext } from "@/modules/auth/auth.types";
import { recordAdminAction } from "@/modules/shared/audit.service";

export async function createStaffTask(
  actor: ActorContext,
  input: {
    eventId: string;
    title: string;
    description: string;
    assigneeId?: string;
  },
) {
  assertPermission(actor, "task:write");

  const task = await db.staffTask.create({
    data: {
      eventId: input.eventId,
      title: input.title,
      description: input.description,
      assigneeId: input.assigneeId,
      status: "OPEN",
    },
  });

  await recordAdminAction(db, {
    eventId: input.eventId,
    actorId: actor.userId,
    entityType: "task",
    entityId: task.id,
    action: "task.created",
    summary: `Created task ${task.title}`,
  });

  return task;
}

export async function createIncident(
  actor: ActorContext,
  input: {
    eventId: string;
    title: string;
    description: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    attendeeId?: string;
  },
) {
  assertPermission(actor, "incident:write");

  const incident = await db.incidentLog.create({
    data: {
      eventId: input.eventId,
      title: input.title,
      description: input.description,
      severity: input.severity,
      attendeeId: input.attendeeId,
      reportedById: actor.userId,
      status: "OPEN",
    },
  });

  await recordAdminAction(db, {
    eventId: input.eventId,
    actorId: actor.userId,
    entityType: "incident",
    entityId: incident.id,
    action: "incident.created",
    summary: `Logged incident ${incident.title}`,
  });

  return incident;
}
