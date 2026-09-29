import { listPublicEvents } from "@/modules/events/event.service";
import { apiError, apiSuccess } from "@/modules/shared/http";

export async function GET() {
  try {
    const events = await listPublicEvents();
    return apiSuccess(events);
  } catch (error) {
    return apiError(error);
  }
}
