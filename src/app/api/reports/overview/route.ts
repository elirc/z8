import { requireActor } from "@/modules/auth/session";
import { getOverviewReport } from "@/modules/reporting/reporting.service";
import { apiError, apiSuccess } from "@/modules/shared/http";

export async function GET() {
  try {
    const actor = await requireActor();
    const report = await getOverviewReport(actor);
    return apiSuccess(report);
  } catch (error) {
    return apiError(error);
  }
}
