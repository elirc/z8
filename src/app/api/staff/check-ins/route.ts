import { requireActor } from "@/modules/auth/session";
import { checkInSchema } from "@/modules/registrations/registration.schemas";
import { checkInAttendee } from "@/modules/registrations/registration.service";
import { apiError, apiSuccess, parseJsonBody } from "@/modules/shared/http";

export async function POST(request: Request) {
  try {
    const actor = await requireActor();
    const body = await parseJsonBody(request, checkInSchema);
    const result = await checkInAttendee(actor, body);
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
