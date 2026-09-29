import { env } from "@/lib/env";

export function buildMockUploadPlan(input: {
  kind: "EVENT_BANNER" | "SPEAKER_HEADSHOT" | "SESSION_ATTACHMENT";
  fileName: string;
}) {
  const safeName = input.fileName.toLowerCase().replace(/\s+/g, "-");
  const storageKey = `${input.kind.toLowerCase()}/${Date.now()}-${safeName}`;

  return {
    storageKey,
    uploadUrl: `${env.UPLOADS_BASE_URL}/${storageKey}`,
    publicUrl: `${env.UPLOADS_BASE_URL}/${storageKey}`,
    note: "Mock presign response for learning mode. Replace with S3/R2/GCS integration in production.",
  };
}
