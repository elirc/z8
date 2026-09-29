import { NextResponse } from "next/server";
import { z } from "zod";

export class AppError extends Error {
  statusCode: number;
  details?: unknown;

  constructor(message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export async function parseJsonBody<TSchema extends z.ZodTypeAny>(
  request: Request,
  schema: TSchema,
) {
  const body = await request.json().catch(() => null);
  const result = schema.safeParse(body);

  if (!result.success) {
    throw new AppError("Invalid request body", 400, result.error.flatten());
  }

  return result.data;
}

export function parseRouteParams<TSchema extends z.ZodTypeAny>(
  params: unknown,
  schema: TSchema,
) {
  const result = schema.safeParse(params);

  if (!result.success) {
    throw new AppError("Invalid route params", 400, result.error.flatten());
  }

  return result.data;
}

export function apiSuccess<TData>(data: TData, status = 200) {
  return NextResponse.json(data, { status });
}

export function apiError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message, details: error.details },
      { status: error.statusCode },
    );
  }

  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 },
  );
}
