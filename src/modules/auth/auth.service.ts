import { compare } from "bcryptjs";

import { db } from "@/lib/db";
import { AppError } from "@/modules/shared/http";

import { createAuthRepository } from "./auth.repository";
import { clearSessionCookie, createUserSession, getSessionContext } from "./session";

const repository = createAuthRepository(db);

export async function loginWithPassword(input: {
  email: string;
  password: string;
}) {
  const user = await repository.findUserByEmail(input.email);

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isValid = await compare(input.password, user.passwordHash);

  if (!isValid) {
    throw new AppError("Invalid email or password", 401);
  }

  await createUserSession(user.id);

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
  };
}

export async function logoutCurrentSession() {
  const session = await getSessionContext();

  if (session) {
    await repository.deleteSessionById(session.sessionId);
  }

  await clearSessionCookie();

  return { ok: true };
}
