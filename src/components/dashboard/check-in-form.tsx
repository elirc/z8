"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { apiClient } from "@/lib/api-client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function CheckInForm() {
  const [eventId, setEventId] = useState("");
  const [code, setCode] = useState("");
  const mutation = useMutation({
    mutationFn: () =>
      apiClient<{ registrationId: string; status: string }>(
        "/api/staff/check-ins",
        {
          method: "POST",
          body: JSON.stringify({ eventId, code }),
        },
      ),
  });

  return (
    <Card className="max-w-md">
      <h2 className="text-xl font-semibold">Onsite Check-In</h2>
      <p className="mt-2 text-sm text-slate-600">
        Optimized for mobile staff usage. Scan or type a confirmation / QR payload.
      </p>
      <div className="mt-4 space-y-3">
        <input
          value={eventId}
          onChange={(event) => setEventId(event.target.value)}
          placeholder="Event ID"
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
        />
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Confirmation or QR code"
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
        />
        <Button className="w-full" onClick={() => mutation.mutate()}>
          {mutation.isPending ? "Checking in..." : "Check In Attendee"}
        </Button>
      </div>
      {mutation.isSuccess ? (
        <p className="mt-3 text-sm text-emerald-700">
          Checked in registration {mutation.data.registrationId}
        </p>
      ) : null}
      {mutation.isError ? (
        <p className="mt-3 text-sm text-red-700">{mutation.error.message}</p>
      ) : null}
    </Card>
  );
}
