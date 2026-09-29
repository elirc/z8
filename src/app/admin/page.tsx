import { ReportingOverview } from "@/components/dashboard/reporting-overview";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { getAdminEventDashboard } from "@/modules/events/event.service";
import { getSessionContext } from "@/modules/auth/session";

export default async function AdminPage() {
  const session = await getSessionContext();

  if (!session) {
    return (
      <AppShell>
        <Card>
          Sign in as staff or admin to access the internal operations dashboard.
        </Card>
      </AppShell>
    );
  }

  const events = await getAdminEventDashboard(session.actor).catch(() => []);

  return (
    <AppShell>
      <section className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-orange-600">
          Internal operations
        </p>
        <h2 className="text-3xl font-semibold">Admin dashboard</h2>
        <p className="max-w-3xl text-sm leading-7 text-slate-600">
          This screen is intentionally driven by backend summaries instead of putting
          business logic in components. A junior engineer often computes too much in
          the UI; a stronger engineer asks which data shape the server should own.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {events.length === 0 ? (
          <Card>
            No admin events loaded yet. In this learning repo that often means the
            Prisma layer was not installed or seeded, not that the backend structure is
            missing.
          </Card>
        ) : (
          events.map((event) => (
            <Card key={event.id}>
              <h3 className="text-xl font-semibold">{event.title}</h3>
              <div className="mt-4 grid gap-2 text-sm text-slate-600">
                <p>Status: {event.status}</p>
                <p>Starts: {formatDateTime(event.startsAt)}</p>
                <p>Registrations: {event.registrationCount}</p>
                <p>Confirmed: {event.confirmedCount}</p>
                <p>Waitlist: {event.waitlistCount}</p>
                <p>Sessions: {event.sessionCount}</p>
              </div>
            </Card>
          ))
        )}
      </section>

      <ReportingOverview />
    </AppShell>
  );
}
