import { db } from "@/lib/db";
import { AppError } from "@/modules/shared/http";
import { recordAdminAction } from "@/modules/shared/audit.service";

import { assertPermission } from "@/modules/auth/permissions";
import type { ActorContext } from "@/modules/auth/auth.types";

import { createEventRepository, type EventRepository } from "./event.repository";
import type { EventDetail, EventListItem } from "./event.types";

const repository = createEventRepository(db);

export async function listPublicEvents(): Promise<EventListItem[]> {
  const events = await repository.listPublishedEvents();

  return events.map((event) => ({
    id: event.id,
    slug: event.slug,
    title: event.title,
    summary: event.summary,
    city: event.city,
    venue: event.venue,
    timezone: event.timezone,
    status: event.status,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    attendeeCapacity: event.attendeeCapacity,
    confirmedCount: event.registrations.length,
  }));
}

export async function getPublicEventDetail(eventId: string): Promise<EventDetail> {
  const event = await repository.findPublicEventById(eventId);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    summary: event.summary,
    description: event.description,
    city: event.city,
    venue: event.venue,
    timezone: event.timezone,
    status: event.status,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    registrationOpenAt: event.registrationOpenAt,
    registrationCloseAt: event.registrationCloseAt,
    attendeeCapacity: event.attendeeCapacity,
    confirmedCount: event.registrations.filter((item) =>
      ["CONFIRMED", "CHECKED_IN"].includes(item.status),
    ).length,
    sessions: event.sessions.map((session) => ({
      id: session.id,
      title: session.title,
      description: session.description,
      room: session.room,
      startsAt: session.startsAt,
      endsAt: session.endsAt,
      type: session.type,
      capacity: session.capacity,
      reservedCount: session.registrations.length,
      speakers: session.speakers.map(({ speaker }) => ({
        id: speaker.id,
        firstName: speaker.firstName,
        lastName: speaker.lastName,
        title: speaker.title,
        company: speaker.company,
      })),
    })),
  };
}

export async function getPublicEventDetailBySlug(slug: string): Promise<EventDetail> {
  const event = await repository.findPublicEventBySlug(slug);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    summary: event.summary,
    description: event.description,
    city: event.city,
    venue: event.venue,
    timezone: event.timezone,
    status: event.status,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    registrationOpenAt: event.registrationOpenAt,
    registrationCloseAt: event.registrationCloseAt,
    attendeeCapacity: event.attendeeCapacity,
    confirmedCount: event.registrations.filter((item) =>
      ["CONFIRMED", "CHECKED_IN"].includes(item.status),
    ).length,
    sessions: event.sessions.map((session) => ({
      id: session.id,
      title: session.title,
      description: session.description,
      room: session.room,
      startsAt: session.startsAt,
      endsAt: session.endsAt,
      type: session.type,
      capacity: session.capacity,
      reservedCount: session.registrations.length,
      speakers: session.speakers.map(({ speaker }) => ({
        id: speaker.id,
        firstName: speaker.firstName,
        lastName: speaker.lastName,
        title: speaker.title,
        company: speaker.company,
      })),
    })),
  };
}

export async function createEvent(
  actor: ActorContext,
  input: Parameters<EventRepository["createEvent"]>[0],
) {
  assertPermission(actor, "event:write");

  const event = await repository.createEvent(input);

  await recordAdminAction(db, {
    eventId: event.id,
    actorId: actor.userId,
    entityType: "event",
    entityId: event.id,
    action: "event.created",
    summary: `Created event ${event.title}`,
  });

  return event;
}

export async function createEventSession(
  actor: ActorContext,
  input: Parameters<EventRepository["createSession"]>[0],
) {
  assertPermission(actor, "session:write");

  const session = await repository.createSession(input);

  await recordAdminAction(db, {
    eventId: input.eventId,
    actorId: actor.userId,
    entityType: "session",
    entityId: session.id,
    action: "session.created",
    summary: `Created session ${session.title}`,
  });

  return session;
}

export async function getAdminEventDashboard(actor: ActorContext) {
  assertPermission(actor, "event:read");

  const events = await repository.listAdminEvents(actor.organizationId);

  return events.map((event) => ({
    id: event.id,
    title: event.title,
    slug: event.slug,
    status: event.status,
    startsAt: event.startsAt,
    attendeeCapacity: event.attendeeCapacity,
    registrationCount: event.registrations.length,
    confirmedCount: event.registrations.filter((item) =>
      ["CONFIRMED", "CHECKED_IN"].includes(item.status),
    ).length,
    waitlistCount: event.registrations.filter((item) => item.status === "WAITLISTED")
      .length,
    sessionCount: event.sessions.length,
  }));
}
