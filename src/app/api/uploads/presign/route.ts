import { z } from "zod";

import { requireActor } from "@/modules/auth/session";
import { assertPermission } from "@/modules/auth/permissions";
import { buildMockUploadPlan } from "@/modules/uploads/upload.service";
import { apiError, apiSuccess, parseJsonBody } from "@/modules/shared/http";

const schema = z.object({
  kind: z.enum(["EVENT_BANNER", "SPEAKER_HEADSHOT", "SESSION_ATTACHMENT"]),
  fileName: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const actor = await requireActor();
    assertPermission(actor, "upload:write");
    const body = await parseJsonBody(request, schema);
    return apiSuccess(buildMockUploadPlan(body), 201);
  } catch (error) {
    return apiError(error);
  }
}
