import type { UserRole } from "@prisma/client";

export type ActorContext = {
  userId: string;
  organizationId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
};

export type SessionContext = {
  actor: ActorContext;
  sessionId: string;
  expiresAt: Date;
};

export type Permission =
  | "event:read"
  | "event:write"
  | "session:write"
  | "speaker:write"
  | "registration:create"
  | "registration:read:self"
  | "registration:read:all"
  | "registration:approve"
  | "registration:override"
  | "checkin:write"
  | "task:write"
  | "incident:write"
  | "report:read"
  | "upload:write";
