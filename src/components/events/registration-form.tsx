"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { apiClient } from "@/lib/api-client";

import { Button } from "@/components/ui/button";

export function RegistrationForm({
  eventId,
  sessionOptions,
}: {
  eventId: string;
  sessionOptions: Array<{ id: string; title: string }>;
}) {
  const [selectedSessionIds, setSelectedSessionIds] = useState<string[]>([]);
  const mutation = useMutation({
    mutationFn: () =>
      apiClient<{ confirmationCode: string; status: string }>(
        `/api/events/${eventId}/registrations`,
        {
          method: "POST",
          body: JSON.stringify({ sessionIds: selectedSessionIds }),
        },
      ),
  });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {sessionOptions.map((session) => (
          <label
            key={session.id}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
          >
            <input
              type="checkbox"
              checked={selectedSessionIds.includes(session.id)}
              onChange={(event) => {
                setSelectedSessionIds((current) =>
                  event.target.checked
                    ? [...current, session.id]
                    : current.filter((item) => item !== session.id),
                );
              }}
            />
            <span>{session.title}</span>
          </label>
        ))}
      </div>
      <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
        {mutation.isPending ? "Submitting..." : "Register for Event"}
      </Button>
      {mutation.isSuccess ? (
        <p className="text-sm text-emerald-700">
          Registration created. Confirmation code: {mutation.data.confirmationCode}
        </p>
      ) : null}
      {mutation.isError ? (
        <p className="text-sm text-red-700">{mutation.error.message}</p>
      ) : null}
    </div>
  );
}
