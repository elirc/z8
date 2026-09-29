import { describe, expect, it } from "vitest";

import { can } from "@/modules/auth/permissions";
import type { ActorContext } from "@/modules/auth/auth.types";

const adminActor: ActorContext = {
  userId: "admin-1",
  organizationId: "org-1",
  email: "admin@example.com",
  firstName: "Admin",
  lastName: "User",
  role: "ORGANIZER_ADMIN",
};

const attendeeActor: ActorContext = {
  userId: "attendee-1",
  organizationId: "org-1",
  email: "attendee@example.com",
  firstName: "Public",
  lastName: "Attendee",
  role: "PUBLIC_ATTENDEE",
};

describe("permissions", () => {
  it("allows admins to read reports", () => {
    expect(can(adminActor, "report:read")).toBe(true);
  });

  it("prevents attendees from writing sessions", () => {
    expect(can(attendeeActor, "session:write")).toBe(false);
  });
});
