import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { getMyRegistrations } from "@/modules/registrations/registration.service";
import { getSessionContext } from "@/modules/auth/session";

export default async function MyRegistrationPage({
  params,
}: {
  params: Promise<{ registrationId: string }>;
}) {
  const { registrationId } = await params;
  const session = await getSessionContext();

  if (!session) {
    return (
      <AppShell>
        <Card>Please sign in to view your registration details.</Card>
      </AppShell>
    );
  }

  const registrations = await getMyRegistrations(session.actor).catch(() => []);
  const registration = registrations.find((item) => item.id === registrationId);

  if (!registration) {
    notFound();
  }

  return (
    <AppShell>
      <Card className="space-y-4">
        <h2 className="text-2xl font-semibold">My registration</h2>
        <div className="grid gap-2 text-sm text-slate-600">
          <p>Event: {registration.event.title}</p>
          <p>Status: {registration.status}</p>
          <p>Confirmation code: {registration.confirmationCode}</p>
          <p>QR payload: {registration.qrCodePayload}</p>
          <p>Created: {formatDateTime(registration.createdAt)}</p>
        </div>
        <div>
          <h3 className="text-lg font-semibold">Selected sessions</h3>
          <div className="mt-3 space-y-3">
            {registration.sessions.map((selection) => (
              <div
                key={selection.sessionId}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
              >
                {selection.session.title} · {selection.status}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </AppShell>
  );
}
