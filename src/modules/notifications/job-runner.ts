import { db } from "@/lib/db";
import { env } from "@/lib/env";

type JobRunResult = {
  processed: number;
  sent: number;
  failed: number;
  note: string;
};

async function markJobSent(jobId: string) {
  return db.notificationJob.update({
    where: { id: jobId },
    data: {
      status: "SENT",
    },
  });
}

async function markJobFailed(jobId: string, lastError: string) {
  return db.notificationJob.update({
    where: { id: jobId },
    data: {
      status: "FAILED",
      attempts: {
        increment: 1,
      },
      lastError,
    },
  });
}

async function deliverJob(job: {
  id: string;
  type: string;
  payload: unknown;
}) {
  if (!env.APP_URL) {
    throw new Error("Missing APP_URL");
  }

  return {
    delivered: true,
    transport: "mock-email",
    jobType: job.type,
    payload: job.payload,
  };
}

export async function processDueNotificationJobs(now = new Date()): Promise<JobRunResult> {
  const jobs = await db.notificationJob.findMany({
    where: {
      status: "PENDING",
      runAt: {
        lte: now,
      },
    },
    take: 50,
    orderBy: {
      runAt: "asc",
    },
  });

  let sent = 0;
  let failed = 0;

  for (const job of jobs) {
    await db.notificationJob.update({
      where: { id: job.id },
      data: {
        status: "PROCESSING",
      },
    });

    try {
      await deliverJob(job);
      await markJobSent(job.id);
      sent += 1;
    } catch (error) {
      await markJobFailed(
        job.id,
        error instanceof Error ? error.message : "Unknown delivery error",
      );
      failed += 1;
    }
  }

  return {
    processed: jobs.length,
    sent,
    failed,
    note: "Learning-mode job runner. Replace with a real queue worker and idempotency strategy for production.",
  };
}
