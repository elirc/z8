import { CheckInForm } from "@/components/dashboard/check-in-form";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";

export default function StaffCheckInPage() {
  return (
    <AppShell>
      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <CheckInForm />
        <Card className="space-y-4">
          <h2 className="text-2xl font-semibold">Staff notes for onsite teams</h2>
          <div className="space-y-3 text-sm leading-7 text-slate-600">
            <p>Use confirmation code or QR payload lookup.</p>
            <p>Only confirmed registrations should pass the event check-in workflow.</p>
            <p>Manual overrides should be recorded with staff reason and actor identity.</p>
            <p>
              In a production build this screen would support camera scanning, offline
              queueing, and stronger duplicate-check handling.
            </p>
          </div>
        </Card>
      </section>
    </AppShell>
  );
}
