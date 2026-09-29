import { z } from "zod";

import { requireActor } from "@/modules/auth/session";
import { registrationStatusUpdateSchema } from "@/modules/registrations/registration.schemas";
import { updateRegistrationStatus } from "@/modules/registrations/registration.service";
import {
  apiError,
  apiSuccess,
  parseJsonBody,
  parseRouteParams,
} from "@/modules/shared/http";

const paramsSchema = z.object({
  registrationId: z.string().min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ registrationId: string }> },
) {
  try {
    const actor = await requireActor();
    const params = parseRouteParams(await context.params, paramsSchema);
    const body = await parseJsonBody(request, registrationStatusUpdateSchema);
    const registration = await updateRegistrationStatus(actor, {
      registrationId: params.registrationId,
      currentStatus: body.currentStatus,
      nextStatus: body.nextStatus,
      reason: body.reason,
    });

    return apiSuccess(registration);
  } catch (error) {
    return apiError(error);
  }
}
