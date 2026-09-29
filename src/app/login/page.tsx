import { LoginForm } from "@/components/auth/login-form";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <AppShell>
      <Card className="mx-auto w-full max-w-lg">
        <h2 className="text-2xl font-semibold">Login</h2>
        <p className="mt-2 text-sm text-slate-600">
          For the learning build, login is modeled with a simple credentials flow and
          database-backed sessions.
        </p>
        <LoginForm />
      </Card>
    </AppShell>
  );
}
