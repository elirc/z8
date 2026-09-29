import type { PrismaClient } from "@prisma/client";

export function createAuthRepository(db: PrismaClient) {
  return {
    findUserByEmail(email: string) {
      return db.user.findUnique({
        where: { email },
      });
    },
    findSessionByToken(sessionToken: string) {
      return db.userSession.findUnique({
        where: { sessionToken },
        include: {
          user: true,
        },
      });
    },
    createSession(input: {
      userId: string;
      sessionToken: string;
      expiresAt: Date;
      ipAddress?: string;
      userAgent?: string;
    }) {
      return db.userSession.create({
        data: input,
      });
    },
    deleteSession(sessionToken: string) {
      return db.userSession.deleteMany({
        where: { sessionToken },
      });
    },
    deleteSessionById(id: string) {
      return db.userSession.delete({
        where: { id },
      });
    },
    touchSession(sessionId: string) {
      return db.userSession.update({
        where: { id: sessionId },
        data: {
          lastSeenAt: new Date(),
        },
      });
    },
  };
}
