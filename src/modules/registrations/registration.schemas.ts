import { z } from "zod";

export const createRegistrationSchema = z.object({
  sessionIds: z.array(z.string()).max(5),
});

export const registrationStatusUpdateSchema = z.object({
  currentStatus: z.enum(["PENDING", "CONFIRMED", "WAITLISTED", "CANCELLED", "CHECKED_IN"]),
  nextStatus: z.enum(["PENDING", "CONFIRMED", "WAITLISTED", "CANCELLED", "CHECKED_IN"]),
  reason: z.string().min(3).max(500).optional(),
});

export const checkInSchema = z.object({
  eventId: z.string().min(1),
  code: z.string().min(4),
  sessionId: z.string().min(1).optional(),
});
