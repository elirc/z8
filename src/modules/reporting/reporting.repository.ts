import type { PrismaClient } from "@prisma/client";

export function createReportingRepository(db: PrismaClient) {
  return {
    getOverview(organizationId: string) {
      return db.event.findMany({
        where: { organizationId },
        include: {
          registrations: {
            select: {
              id: true,
              status: true,
              checkedInAt: true,
            },
          },
          sessions: {
            include: {
              registrations: {
                select: {
                  registrationId: true,
                  status: true,
                },
              },
              speakers: {
                select: {
                  speakerId: true,
                },
              },
            },
          },
        },
      });
    },
  };
}
