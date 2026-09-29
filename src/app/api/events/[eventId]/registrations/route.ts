import { requireActor } from "@/modules/auth/session";
import { eventRouteParamsSchema } from "@/modules/events/event.schemas";
import { createRegistrationSchema } from "@/modules/registrations/registration.schemas";
import { createRegistration } from "@/modules/registrations/registration.service";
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
    const body = await parseJsonBody(request, createRegistrationSchema);
    const registration = await createRegistration(actor, {
      eventId: params.eventId,
      sessionIds: body.sessionIds,
    });

    return apiSuccess(
      {
        registrationId: registration.id,
        confirmationCode: registration.confirmationCode,
        status: registration.status,
      },
      201,
    );
  } catch (error) {
    return apiError(error);
  }
}
