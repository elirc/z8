import { db } from "@/lib/db";
import { assertPermission } from "@/modules/auth/permissions";
import type { ActorContext } from "@/modules/auth/auth.types";

import { createReportingRepository } from "./reporting.repository";

const repository = createReportingRepository(db);

export async function getOverviewReport(actor: ActorContext) {
  assertPermission(actor, "report:read");

  const events = await repository.getOverview(actor.organizationId);

  return {
    registrationsByEvent: events.map((event) => ({
      eventId: event.id,
      title: event.title,
      registrations: event.registrations.length,
    })),
    registrationsByStatus: events.flatMap((event) => event.registrations).reduce(
      (accumulator, registration) => {
        accumulator[registration.status] =
          (accumulator[registration.status] ?? 0) + 1;
        return accumulator;
      },
      {} as Record<string, number>,
    ),
    checkInCounts: events.map((event) => ({
      eventId: event.id,
      title: event.title,
      checkedInCount: event.registrations.filter((item) => item.checkedInAt).length,
    })),
    attendanceRate: events.map((event) => {
      const total = event.registrations.length;
      const checkedIn = event.registrations.filter((item) => item.checkedInAt).length;
      return {
        eventId: event.id,
        title: event.title,
        rate: total === 0 ? 0 : checkedIn / total,
      };
    }),
    sessionFillRate: events.flatMap((event) =>
      event.sessions.map((session) => ({
        eventId: event.id,
        sessionId: session.id,
        title: session.title,
        fillRate:
          session.capacity === 0
            ? 0
            : session.registrations.filter((item) => item.status === "RESERVED")
                .length / session.capacity,
      })),
    ),
    speakerSessionSummary: events.flatMap((event) =>
      event.sessions.map((session) => ({
        eventId: event.id,
        sessionId: session.id,
        sessionTitle: session.title,
        speakerCount: session.speakers.length,
        selectionCount: session.registrations.length,
      })),
    ),
  };
}
