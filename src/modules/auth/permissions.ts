import type { UserRole } from "@prisma/client";

import { AppError } from "@/modules/shared/http";

import type { ActorContext, Permission } from "./auth.types";

const rolePermissions: Record<UserRole, Permission[]> = {
  PUBLIC_ATTENDEE: ["event:read", "registration:create", "registration:read:self"],
  SPEAKER: ["event:read", "registration:read:self"],
  EVENT_STAFF: [
    "event:read",
    "registration:read:all",
    "registration:override",
    "checkin:write",
    "task:write",
    "incident:write",
    "upload:write",
  ],
  ORGANIZER_ADMIN: [
    "event:read",
    "event:write",
    "session:write",
    "speaker:write",
    "registration:create",
    "registration:read:self",
    "registration:read:all",
    "registration:approve",
    "registration:override",
    "checkin:write",
    "task:write",
    "incident:write",
    "report:read",
    "upload:write",
  ],
};

export function can(actor: ActorContext, permission: Permission) {
  return rolePermissions[actor.role].includes(permission);
}

export function assertPermission(actor: ActorContext, permission: Permission) {
  if (!can(actor, permission)) {
    throw new AppError(`Missing permission: ${permission}`, 403);
  }
}
