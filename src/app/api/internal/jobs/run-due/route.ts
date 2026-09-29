import { env } from "@/lib/env";
import { processDueNotificationJobs } from "@/modules/notifications/job-runner";
import { AppError, apiError, apiSuccess } from "@/modules/shared/http";

export async function POST(request: Request) {
  try {
    const secret = request.headers.get("x-job-runner-secret");

    if (secret !== env.JOB_RUNNER_SECRET) {
      throw new AppError("Unauthorized job runner request", 401);
    }

    const result = await processDueNotificationJobs();
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
