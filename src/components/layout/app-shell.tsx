import Link from "next/link";
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,146,60,0.18),_transparent_30%),linear-gradient(180deg,_#fff7ed_0%,_#f8fafc_35%,_#e2e8f0_100%)] text-slate-900">
      <header className="border-b border-white/60 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-orange-600">
              Event Operations Dashboard
            </p>
            <h1 className="text-lg font-bold">Northstar Events Control Plane</h1>
          </div>
          <nav className="flex items-center gap-4 text-sm font-medium text-slate-700">
            <Link href="/">Public</Link>
            <Link href="/admin">Admin</Link>
            <Link href="/staff/check-in">Staff Check-In</Link>
            <Link href="/login">Login</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        {children}
      </main>
    </div>
  );
}
