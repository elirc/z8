import type { PrismaClient } from "@prisma/client";

export function createEventRepository(db: PrismaClient) {
  return {
    listPublishedEvents() {
      return db.event.findMany({
        where: {
          status: {
            in: ["PUBLISHED", "LIVE"],
          },
        },
        include: {
          registrations: {
            where: {
              status: {
                in: ["CONFIRMED", "CHECKED_IN"],
              },
            },
            select: { id: true },
          },
        },
        orderBy: {
          startsAt: "asc",
        },
      });
    },
    findPublicEventById(eventId: string) {
      return db.event.findUnique({
        where: { id: eventId },
        include: {
          registrations: {
            select: {
              id: true,
              status: true,
            },
          },
          sessions: {
            include: {
              speakers: {
                include: {
                  speaker: true,
                },
              },
              registrations: {
                where: {
                  status: "RESERVED",
                },
                select: { registrationId: true },
              },
            },
            orderBy: {
              startsAt: "asc",
            },
          },
        },
      });
    },
    findPublicEventBySlug(slug: string) {
      return db.event.findUnique({
        where: { slug },
        include: {
          registrations: {
            select: {
              id: true,
              status: true,
            },
          },
          sessions: {
            include: {
              speakers: {
                include: {
                  speaker: true,
                },
              },
              registrations: {
                where: {
                  status: "RESERVED",
                },
                select: { registrationId: true },
              },
            },
            orderBy: {
              startsAt: "asc",
            },
          },
        },
      });
    },
    createEvent(input: {
      organizationId: string;
      createdById: string;
      slug: string;
      title: string;
      summary: string;
      description: string;
      venue: string;
      city: string;
      timezone: string;
      status: "DRAFT" | "PUBLISHED" | "LIVE" | "COMPLETED" | "CANCELLED";
      startsAt: Date;
      endsAt: Date;
      registrationOpenAt: Date;
      registrationCloseAt: Date;
      attendeeCapacity: number;
    }) {
      return db.event.create({
        data: input,
      });
    },
    createSession(input: {
      eventId: string;
      title: string;
      description: string;
      room: string;
      startsAt: Date;
      endsAt: Date;
      type: "KEYNOTE" | "WORKSHOP" | "BREAKOUT" | "PANEL";
      capacity: number;
      speakerIds: string[];
    }) {
      return db.eventSession.create({
        data: {
          eventId: input.eventId,
          title: input.title,
          description: input.description,
          room: input.room,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          type: input.type,
          capacity: input.capacity,
          speakers: {
            create: input.speakerIds.map((speakerId) => ({
              speakerId,
            })),
          },
        },
      });
    },
    listAdminEvents(organizationId: string) {
      return db.event.findMany({
        where: { organizationId },
        include: {
          registrations: {
            select: { id: true, status: true },
          },
          sessions: {
            select: { id: true, capacity: true },
          },
        },
        orderBy: {
          startsAt: "desc",
        },
      });
    },
  };
}

export type EventRepository = ReturnType<typeof createEventRepository>;
