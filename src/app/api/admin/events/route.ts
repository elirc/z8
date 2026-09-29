import { requireActor } from "@/modules/auth/session";
import { createEventSchema } from "@/modules/events/event.schemas";
import { createEvent, getAdminEventDashboard } from "@/modules/events/event.service";
import { apiError, apiSuccess, parseJsonBody } from "@/modules/shared/http";

export async function GET() {
  try {
    const actor = await requireActor();
    const events = await getAdminEventDashboard(actor);
    return apiSuccess(events);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireActor();
    const body = await parseJsonBody(request, createEventSchema);
    const event = await createEvent(actor, {
      organizationId: actor.organizationId,
      createdById: actor.userId,
      slug: body.slug,
      title: body.title,
      summary: body.summary,
      description: body.description,
      venue: body.venue,
      city: body.city,
      timezone: body.timezone,
      status: body.status,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
      registrationOpenAt: new Date(body.registrationOpenAt),
      registrationCloseAt: new Date(body.registrationCloseAt),
      attendeeCapacity: body.attendeeCapacity,
    });

    return apiSuccess(event, 201);
  } catch (error) {
    return apiError(error);
  }
}
