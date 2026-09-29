import Link from "next/link";

import { formatDateTime } from "@/lib/utils";
import type { EventListItem } from "@/modules/events/event.types";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function EventList({ events }: { events: EventListItem[] }) {
  if (events.length === 0) {
    return (
      <Card>
        <h3 className="text-xl font-semibold">No events loaded</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          In learning mode this usually means the database was not installed or seeded
          yet. The code path is still valuable to study because the page reads from the
          same service layer the running app would use in production.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {events.map((event) => (
        <Card key={event.id} className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <Badge tone={event.status === "LIVE" ? "success" : "neutral"}>
              {event.status}
            </Badge>
            <span className="text-sm text-slate-500">{event.city}</span>
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold">{event.title}</h2>
            <p className="text-sm leading-6 text-slate-600">{event.summary}</p>
          </div>
          <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
            <p>Starts: {formatDateTime(event.startsAt)}</p>
            <p>Venue: {event.venue}</p>
            <p>Confirmed: {event.confirmedCount}</p>
            <p>Capacity: {event.attendeeCapacity}</p>
          </div>
          <Link
            href={`/events/${event.slug}`}
            className="text-sm font-semibold text-orange-700"
          >
            View event details
          </Link>
        </Card>
      ))}
    </div>
  );
}
