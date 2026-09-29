import { requireActor } from "@/modules/auth/session";
import {
  createSessionSchema,
  eventRouteParamsSchema,
} from "@/modules/events/event.schemas";
import { createEventSession } from "@/modules/events/event.service";
import {
  apiError,
  apiSuccess,
  parseJsonBody,
  parseRouteParams,
} from "@/modules/shared/http";

export async function POST(
  request: Request,
  context: { params: Promise<{ eventId: string }> },
) {
  try {
    const actor = await requireActor();
    const params = parseRouteParams(await context.params, eventRouteParamsSchema);
    const body = await parseJsonBody(request, createSessionSchema);
    const session = await createEventSession(actor, {
      eventId: params.eventId,
      title: body.title,
      description: body.description,
      room: body.room,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
      type: body.type,
      capacity: body.capacity,
      speakerIds: body.speakerIds,
    });

    return apiSuccess(session, 201);
  } catch (error) {
    return apiError(error);
  }
}
