export type ApiErrorShape = {
  error: string;
  details?: unknown;
};

export async function apiClient<TResponse>(
  input: RequestInfo,
  init?: RequestInit,
): Promise<TResponse> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as ApiErrorShape | null;
    throw new Error(error?.error ?? "Request failed");
  }

  return (await response.json()) as TResponse;
}
