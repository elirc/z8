import { logoutCurrentSession } from "@/modules/auth/auth.service";
import { apiError, apiSuccess } from "@/modules/shared/http";

export async function POST() {
  try {
    const result = await logoutCurrentSession();
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
