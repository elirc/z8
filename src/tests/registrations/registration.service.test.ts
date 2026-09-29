import { describe, expect, it, vi } from "vitest";

import type { ActorContext } from "@/modules/auth/auth.types";
import { createRegistrationService } from "@/modules/registrations/registration.service";

const attendeeActor: ActorContext = {
  userId: "attendee-1",
  organizationId: "org-1",
  email: "attendee@example.com",
  firstName: "Attendee",
  lastName: "User",
  role: "PUBLIC_ATTENDEE",
};

describe("registration service", () => {
  it("creates a confirmed registration and notification when event capacity exists", async () => {
    const createRegistrationMock = vi.fn(async (input) => ({
      id: "registration-1",
      status: input.status,
      confirmationCode: input.confirmationCode,
    }));
    const enqueueNotificationMock = vi.fn(async () => ({}));
    const recordAuditMock = vi.fn(async () => ({}));

    const service = createRegistrationService({
      repository: {
        findEventForRegistration: vi.fn(async () => ({
          id: "event-1",
          slug: "spring-summit",
          attendeeCapacity: 100,
          registrationOpenAt: new Date("2026-01-01T00:00:00.000Z"),
          registrationCloseAt: new Date("2026-12-31T00:00:00.000Z"),
          registrations: [],
          sessions: [
            {
              id: "session-1",
              capacity: 20,
              registrations: [],
            },
          ],
        })),
        findExistingRegistration: vi.fn(async () => null),
        createRegistration: createRegistrationMock,
        updateRegistrationStatus: vi.fn(),
        findRegistrationByCode: vi.fn(),
        createCheckIn: vi.fn(),
        getMyRegistrations: vi.fn(),
        enqueueNotification: enqueueNotificationMock,
      },
      recordAudit: recordAuditMock,
    });

    const result = await service.createRegistration(attendeeActor, {
      eventId: "event-1",
      sessionIds: ["session-1"],
    });

    expect(result.status).toBe("CONFIRMED");
    expect(createRegistrationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "CONFIRMED",
        sessionSelections: [{ sessionId: "session-1", status: "RESERVED" }],
      }),
    );
    expect(enqueueNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "REGISTRATION_CONFIRMATION",
      }),
    );
    expect(recordAuditMock).toHaveBeenCalled();
  });

  it("waitlists when event capacity is exhausted", async () => {
    const service = createRegistrationService({
      repository: {
        findEventForRegistration: vi.fn(async () => ({
          id: "event-1",
          slug: "spring-summit",
          attendeeCapacity: 1,
          registrationOpenAt: new Date("2026-01-01T00:00:00.000Z"),
          registrationCloseAt: new Date("2026-12-31T00:00:00.000Z"),
          registrations: [{ id: "existing-registration" }],
          sessions: [
            {
              id: "session-1",
              capacity: 20,
              registrations: [],
            },
          ],
        })),
        findExistingRegistration: vi.fn(async () => null),
        createRegistration: vi.fn(async (input) => ({
          id: "registration-1",
          status: input.status,
          confirmationCode: input.confirmationCode,
        })),
        updateRegistrationStatus: vi.fn(),
        findRegistrationByCode: vi.fn(),
        createCheckIn: vi.fn(),
        getMyRegistrations: vi.fn(),
        enqueueNotification: vi.fn(async () => ({})),
      },
      recordAudit: vi.fn(async () => ({})),
    });

    const result = await service.createRegistration(attendeeActor, {
      eventId: "event-1",
      sessionIds: ["session-1"],
    });

    expect(result.status).toBe("WAITLISTED");
  });
});
