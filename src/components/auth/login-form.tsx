"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiClient } from "@/lib/api-client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@northstar.events");
  const [password, setPassword] = useState("Password123!");

  const mutation = useMutation({
    mutationFn: () =>
      apiClient<{ user: { email: string; role: string } }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    onSuccess: () => {
      router.push("/admin");
      router.refresh();
    },
  });

  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate();
      }}
    >
      <input
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        name="email"
        type="email"
        placeholder="Email"
        className="w-full rounded-2xl border border-slate-300 px-4 py-3"
      />
      <input
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        name="password"
        type="password"
        placeholder="Password"
        className="w-full rounded-2xl border border-slate-300 px-4 py-3"
      />
      <button
        type="submit"
        className="w-full rounded-full bg-slate-950 px-4 py-3 text-sm font-semibold text-white"
      >
        {mutation.isPending ? "Signing in..." : "Sign In"}
      </button>
      <div className="space-y-2 text-sm text-slate-600">
        <p>
          Demo emails: <code>admin@northstar.events</code>,{" "}
          <code>staff@northstar.events</code>.
        </p>
        {mutation.isError ? (
          <p className="text-red-700">{mutation.error.message}</p>
        ) : null}
      </div>
    </form>
  );
}
