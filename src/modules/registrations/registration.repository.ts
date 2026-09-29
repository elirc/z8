import type { PrismaClient } from "@prisma/client";

export function createRegistrationRepository(db: PrismaClient) {
  return {
    findEventForRegistration(eventId: string) {
      return db.event.findUnique({
        where: { id: eventId },
        include: {
          registrations: {
            where: {
              status: {
                in: ["CONFIRMED", "CHECKED_IN"],
              },
            },
            select: { id: true },
          },
          sessions: {
            include: {
              registrations: {
                where: {
                  status: "RESERVED",
                },
                select: { registrationId: true },
              },
            },
          },
        },
      });
    },
    findExistingRegistration(eventId: string, attendeeId: string) {
      return db.registration.findUnique({
        where: {
          eventId_attendeeId: {
            eventId,
            attendeeId,
          },
        },
      });
    },
    createRegistration(input: {
      eventId: string;
      attendeeId: string;
      status: "PENDING" | "CONFIRMED" | "WAITLISTED";
      confirmationCode: string;
      qrCodePayload: string;
      sessionSelections: Array<{
        sessionId: string;
        status: "RESERVED" | "WAITLISTED";
      }>;
    }) {
      return db.registration.create({
        data: {
          eventId: input.eventId,
          attendeeId: input.attendeeId,
          status: input.status,
          confirmationCode: input.confirmationCode,
          qrCodePayload: input.qrCodePayload,
          sessions: {
            create: input.sessionSelections,
          },
          statusHistory: {
            create: {
              toStatus: input.status,
            },
          },
        },
        include: {
          sessions: true,
        },
      });
    },
    updateRegistrationStatus(input: {
      registrationId: string;
      status: "PENDING" | "CONFIRMED" | "WAITLISTED" | "CANCELLED" | "CHECKED_IN";
      actorId?: string;
      reason?: string;
      overrideReason?: string;
      checkedInAt?: Date;
    }) {
      return db.registration.update({
        where: { id: input.registrationId },
        data: {
          status: input.status,
          overrideReason: input.overrideReason,
          checkedInAt: input.checkedInAt,
          statusHistory: {
            create: {
              toStatus: input.status,
              changedById: input.actorId,
              reason: input.reason,
            },
          },
        },
      });
    },
    findRegistrationByCode(eventId: string, code: string) {
      return db.registration.findFirst({
        where: {
          eventId,
          OR: [{ confirmationCode: code }, { qrCodePayload: code }],
        },
      });
    },
    createCheckIn(input: {
      eventId: string;
      registrationId: string;
      codeUsed: string;
      checkedInById?: string;
      scope: "EVENT" | "SESSION";
      sessionId?: string;
    }) {
      return db.checkInLog.create({
        data: input,
      });
    },
    getMyRegistrations(attendeeId: string) {
      return db.registration.findMany({
        where: { attendeeId },
        include: {
          event: true,
          sessions: {
            include: {
              session: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    },
    enqueueNotification(input: {
      eventId?: string;
      registrationId?: string;
      type:
        | "REGISTRATION_CONFIRMATION"
        | "WAITLIST_PROMOTION"
        | "EVENT_REMINDER"
        | "EVENT_SUMMARY";
      payload: Record<string, unknown>;
      runAt: Date;
    }) {
      return db.notificationJob.create({
        data: {
          ...input,
          payload: input.payload,
        },
      });
    },
  };
}

export type RegistrationRepository = ReturnType<typeof createRegistrationRepository>;
