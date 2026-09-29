import { eventRouteParamsSchema } from "@/modules/events/event.schemas";
import { getPublicEventDetail } from "@/modules/events/event.service";
import { apiError, apiSuccess, parseRouteParams } from "@/modules/shared/http";

export async function GET(
  _request: Request,
  context: { params: Promise<{ eventId: string }> },
) {
  try {
    const params = parseRouteParams(await context.params, eventRouteParamsSchema);
    const event = await getPublicEventDetail(params.eventId);
    return apiSuccess(event);
  } catch (error) {
    return apiError(error);
  }
}
