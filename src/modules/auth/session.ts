import { cookies, headers } from "next/headers";
import { createHash, randomBytes } from "node:crypto";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { AppError } from "@/modules/shared/http";

import { createAuthRepository } from "./auth.repository";
import type { ActorContext, SessionContext } from "./auth.types";

const repository = createAuthRepository(db);

function hashToken(token: string) {
  return createHash("sha256")
    .update(`${token}:${env.SESSION_SECRET}`)
    .digest("hex");
}

export function generateSessionToken() {
  return randomBytes(32).toString("hex");
}

export async function setSessionCookie(sessionToken: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(env.SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(env.SESSION_COOKIE_NAME);
}

export async function createUserSession(userId: string) {
  const rawToken = generateSessionToken();
  const hashedToken = hashToken(rawToken);
  const headerStore = await headers();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);

  await repository.createSession({
    userId,
    sessionToken: hashedToken,
    expiresAt,
    ipAddress: headerStore.get("x-forwarded-for") ?? undefined,
    userAgent: headerStore.get("user-agent") ?? undefined,
  });

  await setSessionCookie(rawToken, expiresAt);
}

function toActor(user: {
  id: string;
  organizationId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: ActorContext["role"];
}): ActorContext {
  return {
    userId: user.id,
    organizationId: user.organizationId,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
  };
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(env.SESSION_COOKIE_NAME)?.value;

  if (!rawToken) {
    return null;
  }

  const session = await repository.findSessionByToken(hashToken(rawToken));

  if (!session || session.expiresAt < new Date()) {
    return null;
  }

  await repository.touchSession(session.id);

  return {
    actor: toActor(session.user),
    sessionId: session.id,
    expiresAt: session.expiresAt,
  };
}

export async function requireActor() {
  const session = await getSessionContext();

  if (!session) {
    throw new AppError("Authentication required", 401);
  }

  return session.actor;
}
