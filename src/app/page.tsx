import { Activity, CalendarRange, ShieldCheck } from "lucide-react";

import { EventList } from "@/components/events/event-list";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { listPublicEvents } from "@/modules/events/event.service";

export default async function HomePage() {
  const events = await listPublicEvents().catch(() => []);

  return (
    <AppShell>
      <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-5 bg-slate-950 text-white">
          <Badge tone="warning">Public attendee + internal ops</Badge>
          <div className="space-y-4">
            <h2 className="max-w-3xl text-4xl font-semibold tracking-tight">
              A realistic event platform with public registration, staff operations,
              and backend-first engineering boundaries.
            </h2>
            <p className="max-w-2xl text-sm leading-7 text-slate-300">
              This codebase is designed to teach how stronger engineers organize
              workflows, validation, auth, reporting, and audit history instead of
              burying those concerns in UI files.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-white/10 p-4">
              <CalendarRange className="mb-3 h-5 w-5" />
              <p className="text-sm font-semibold">Multi-event operations</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <Activity className="mb-3 h-5 w-5" />
              <p className="text-sm font-semibold">Check-in, waitlists, reporting</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <ShieldCheck className="mb-3 h-5 w-5" />
              <p className="text-sm font-semibold">Explicit RBAC and audit trails</p>
            </div>
          </div>
        </Card>
        <Card className="space-y-4">
          <h3 className="text-xl font-semibold">Recommended study path</h3>
          <ol className="space-y-3 text-sm text-slate-600">
            <li>Read the docs in `docs/architecture` before touching the UI.</li>
            <li>Trace the registration API into the service and repository layers.</li>
            <li>Review permission checks before reviewing components.</li>
            <li>Use the reporting and check-in screens to connect product to backend design.</li>
          </ol>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-orange-600">
              Upcoming events
            </p>
            <h2 className="text-3xl font-semibold">Browse public events</h2>
          </div>
        </div>
        <EventList events={events} />
      </section>
    </AppShell>
  );
}
