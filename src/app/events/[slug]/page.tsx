import { notFound } from "next/navigation";

import { RegistrationForm } from "@/components/events/registration-form";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { getPublicEventDetailBySlug } from "@/modules/events/event.service";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getPublicEventDetailBySlug(slug).catch(() => null);

  if (!event) {
    notFound();
  }

  return (
    <AppShell>
      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <Badge tone={event.status === "LIVE" ? "success" : "neutral"}>
              {event.status}
            </Badge>
            <p className="text-sm text-slate-500">{event.city}</p>
          </div>
          <h2 className="text-4xl font-semibold">{event.title}</h2>
          <p className="max-w-3xl text-sm leading-7 text-slate-600">
            {event.description}
          </p>
          <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
            <p>Starts: {formatDateTime(event.startsAt)}</p>
            <p>Ends: {formatDateTime(event.endsAt)}</p>
            <p>Venue: {event.venue}</p>
            <p>Registration closes: {formatDateTime(event.registrationCloseAt)}</p>
          </div>
        </Card>
        <Card>
          <h3 className="text-xl font-semibold">Register</h3>
          <p className="mt-2 text-sm text-slate-600">
            Choose the sessions you want. Session capacity is tracked independently
            from event registration capacity.
          </p>
          <div className="mt-5">
            <RegistrationForm
              eventId={event.id}
              sessionOptions={event.sessions.map((session) => ({
                id: session.id,
                title: session.title,
              }))}
            />
          </div>
        </Card>
      </section>

      <section className="space-y-4">
        <h3 className="text-2xl font-semibold">Schedule & speakers</h3>
        <div className="grid gap-4">
          {event.sessions.map((session) => (
            <Card key={session.id}>
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h4 className="text-lg font-semibold">{session.title}</h4>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {session.description}
                  </p>
                  <p className="mt-3 text-sm text-slate-500">
                    {formatDateTime(session.startsAt)} · {session.room}
                  </p>
                </div>
                <div className="space-y-2 text-sm text-slate-600">
                  <p>Reserved seats: {session.reservedCount}</p>
                  <p>Capacity: {session.capacity}</p>
                  <p>
                    Speakers:{" "}
                    {session.speakers.map((speaker) => speaker.firstName).join(", ") ||
                      "TBA"}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
