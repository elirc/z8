import { z } from "zod";

export const createEventSchema = z.object({
  slug: z.string().min(3),
  title: z.string().min(3),
  summary: z.string().min(10),
  description: z.string().min(20),
  venue: z.string().min(3),
  city: z.string().min(2),
  timezone: z.string().min(2),
  status: z.enum(["DRAFT", "PUBLISHED", "LIVE", "COMPLETED", "CANCELLED"]),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  registrationOpenAt: z.string().datetime(),
  registrationCloseAt: z.string().datetime(),
  attendeeCapacity: z.number().int().positive(),
});

export const createSessionSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  room: z.string().min(2),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  type: z.enum(["KEYNOTE", "WORKSHOP", "BREAKOUT", "PANEL"]),
  capacity: z.number().int().positive(),
  speakerIds: z.array(z.string()).default([]),
});

export const eventRouteParamsSchema = z.object({
  eventId: z.string().min(1),
});
