import { db } from "@/lib/db";
import { AppError } from "@/modules/shared/http";
import { recordAdminAction } from "@/modules/shared/audit.service";
import { assertPermission } from "@/modules/auth/permissions";
import type { ActorContext } from "@/modules/auth/auth.types";

import {
  createRegistrationRepository,
  type RegistrationRepository,
} from "./registration.repository";
import { assertRegistrationStatusTransition } from "./registration-policy";
import type { RegistrationWorkflowResult } from "./registration.types";

const repository = createRegistrationRepository(db);

type RegistrationServiceDeps = {
  repository: Pick<
    RegistrationRepository,
    | "findEventForRegistration"
    | "findExistingRegistration"
    | "createRegistration"
    | "updateRegistrationStatus"
    | "findRegistrationByCode"
    | "createCheckIn"
    | "getMyRegistrations"
    | "enqueueNotification"
  >;
  recordAudit: (input: {
    eventId?: string;
    actorId?: string;
    entityType: string;
    entityId: string;
    action: string;
    summary: string;
    metadata?: Record<string, unknown>;
  }) => Promise<unknown>;
};

function buildConfirmationCode() {
  return `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export function decideRegistration(
  eventCapacity: { total: number; reserved: number },
  requestedSessions: Array<{
    sessionId: string;
    capacity: number;
    reservedCount: number;
  }>,
): RegistrationWorkflowResult {
  const registrationStatus =
    eventCapacity.reserved >= eventCapacity.total ? "WAITLISTED" : "CONFIRMED";

  const sessionSelections = requestedSessions.map((session) => ({
    sessionId: session.sessionId,
    status:
      session.reservedCount >= session.capacity || registrationStatus === "WAITLISTED"
        ? "WAITLISTED"
        : "RESERVED",
  }));

  return {
    registrationStatus,
    sessionSelections,
  };
}

export function createRegistrationService({
  repository,
  recordAudit,
}: RegistrationServiceDeps) {
  return {
    async createRegistration(
      actor: ActorContext,
      input: {
        eventId: string;
        sessionIds: string[];
      },
    ) {
      assertPermission(actor, "registration:create");

      const [event, existingRegistration] = await Promise.all([
        repository.findEventForRegistration(input.eventId),
        repository.findExistingRegistration(input.eventId, actor.userId),
      ]);

      if (!event) {
        throw new AppError("Event not found", 404);
      }

      if (existingRegistration) {
        throw new AppError("Attendee is already registered for this event", 409);
      }

      const now = new Date();
      if (event.registrationOpenAt > now || event.registrationCloseAt < now) {
        throw new AppError("Registration window is closed", 422);
      }

      const selectedSessionIds = new Set(input.sessionIds);
      const selectedSessions = event.sessions
        .filter((session) => selectedSessionIds.has(session.id))
        .map((session) => ({
          sessionId: session.id,
          capacity: session.capacity,
          reservedCount: session.registrations.length,
        }));

      if (selectedSessions.length !== selectedSessionIds.size) {
        throw new AppError("One or more requested sessions were not found", 422);
      }

      const decision = decideRegistration(
        {
          total: event.attendeeCapacity,
          reserved: event.registrations.length,
        },
        selectedSessions,
      );

      const confirmationCode = buildConfirmationCode();
      const registration = await repository.createRegistration({
        eventId: event.id,
        attendeeId: actor.userId,
        status: decision.registrationStatus,
        confirmationCode,
        qrCodePayload: `${event.slug}:${confirmationCode}`,
        sessionSelections: decision.sessionSelections,
      });

      await repository.enqueueNotification({
        eventId: event.id,
        registrationId: registration.id,
        type:
          registration.status === "WAITLISTED"
            ? "WAITLIST_PROMOTION"
            : "REGISTRATION_CONFIRMATION",
        payload: {
          eventId: event.id,
          registrationId: registration.id,
          attendeeId: actor.userId,
        },
        runAt: new Date(),
      });

      await recordAudit({
        eventId: event.id,
        actorId: actor.userId,
        entityType: "registration",
        entityId: registration.id,
        action: "registration.created",
        summary: `Created registration with status ${registration.status}`,
      });

      return registration;
    },

    async updateRegistrationStatus(
      actor: ActorContext,
      input: {
        registrationId: string;
        currentStatus: "PENDING" | "CONFIRMED" | "WAITLISTED" | "CANCELLED" | "CHECKED_IN";
        nextStatus: "PENDING" | "CONFIRMED" | "WAITLISTED" | "CANCELLED" | "CHECKED_IN";
        reason?: string;
      },
    ) {
      assertPermission(actor, "registration:override");
      assertRegistrationStatusTransition(input.currentStatus, input.nextStatus);

      const updatedRegistration = await repository.updateRegistrationStatus({
        registrationId: input.registrationId,
        status: input.nextStatus,
        actorId: actor.userId,
        reason: input.reason,
        overrideReason: input.reason,
      });

      await recordAudit({
        actorId: actor.userId,
        entityType: "registration",
        entityId: updatedRegistration.id,
        action: "registration.status_changed",
        summary: `Changed registration from ${input.currentStatus} to ${input.nextStatus}`,
        metadata: {
          fromStatus: input.currentStatus,
          toStatus: input.nextStatus,
          reason: input.reason,
        },
      });

      return updatedRegistration;
    },

    async checkInAttendee(
      actor: ActorContext,
      input: {
        eventId: string;
        code: string;
        sessionId?: string;
      },
    ) {
      assertPermission(actor, "checkin:write");

      const registration = await repository.findRegistrationByCode(input.eventId, input.code);

      if (!registration) {
        throw new AppError("Registration not found for provided code", 404);
      }

      if (!["CONFIRMED", "CHECKED_IN"].includes(registration.status)) {
        throw new AppError("Only confirmed attendees may check in", 422);
      }

      if (registration.status !== "CHECKED_IN") {
        await repository.updateRegistrationStatus({
          registrationId: registration.id,
          status: "CHECKED_IN",
          actorId: actor.userId,
          checkedInAt: new Date(),
          reason: "Onsite staff check-in",
        });
      }

      const checkInLog = await repository.createCheckIn({
        eventId: input.eventId,
        registrationId: registration.id,
        codeUsed: input.code,
        checkedInById: actor.userId,
        scope: input.sessionId ? "SESSION" : "EVENT",
        sessionId: input.sessionId,
      });

      await recordAudit({
        eventId: input.eventId,
        actorId: actor.userId,
        entityType: "checkin",
        entityId: checkInLog.id,
        action: "checkin.recorded",
        summary: `Checked in registration ${registration.id}`,
      });

      return {
        registrationId: registration.id,
        status: "CHECKED_IN" as const,
        checkedInAt: checkInLog.checkedInAt,
      };
    },

    async getMyRegistrations(actor: ActorContext) {
      assertPermission(actor, "registration:read:self");
      return repository.getMyRegistrations(actor.userId);
    },
  };
}

const registrationService = createRegistrationService({
  repository,
  recordAudit: (input) => recordAdminAction(db, input),
});

export const createRegistration = registrationService.createRegistration;
export const updateRegistrationStatus = registrationService.updateRegistrationStatus;
export const checkInAttendee = registrationService.checkInAttendee;
export const getMyRegistrations = registrationService.getMyRegistrations;
