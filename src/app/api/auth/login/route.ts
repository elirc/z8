import { loginSchema } from "@/modules/auth/auth.schemas";
import { loginWithPassword } from "@/modules/auth/auth.service";
import { AppError, apiError, apiSuccess } from "@/modules/shared/http";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";

    const rawInput = contentType.includes("application/json")
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());

    const parsed = loginSchema.safeParse(rawInput);

    if (!parsed.success) {
      throw new AppError("Invalid login payload", 400, parsed.error.flatten());
    }

    const input = parsed.data;
    const result = await loginWithPassword(input);
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
