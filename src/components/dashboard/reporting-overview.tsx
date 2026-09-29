"use client";

import { useQuery } from "@tanstack/react-query";

import { apiClient } from "@/lib/api-client";
import { formatPercent } from "@/lib/utils";

import { Card } from "@/components/ui/card";

type OverviewResponse = {
  registrationsByEvent: Array<{ eventId: string; title: string; registrations: number }>;
  registrationsByStatus: Record<string, number>;
  checkInCounts: Array<{ eventId: string; title: string; checkedInCount: number }>;
  attendanceRate: Array<{ eventId: string; title: string; rate: number }>;
  sessionFillRate: Array<{ eventId: string; sessionId: string; title: string; fillRate: number }>;
  speakerSessionSummary: Array<{
    eventId: string;
    sessionId: string;
    sessionTitle: string;
    speakerCount: number;
    selectionCount: number;
  }>;
};

export function ReportingOverview() {
  const query = useQuery({
    queryKey: ["reports", "overview"],
    queryFn: () => apiClient<OverviewResponse>("/api/reports/overview"),
  });

  if (query.isLoading) {
    return <Card>Loading reporting dashboard...</Card>;
  }

  if (query.isError) {
    return <Card>Unable to load reporting data: {query.error.message}</Card>;
  }

  const data = query.data;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <h3 className="text-lg font-semibold">Registrations by Event</h3>
        <div className="mt-4 space-y-3 text-sm text-slate-700">
          {data.registrationsByEvent.map((item) => (
            <div key={item.eventId} className="flex justify-between">
              <span>{item.title}</span>
              <span>{item.registrations}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold">Registrations by Status</h3>
        <div className="mt-4 space-y-3 text-sm text-slate-700">
          {Object.entries(data.registrationsByStatus).map(([status, count]) => (
            <div key={status} className="flex justify-between">
              <span>{status}</span>
              <span>{count}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold">Attendance Rate</h3>
        <div className="mt-4 space-y-3 text-sm text-slate-700">
          {data.attendanceRate.map((item) => (
            <div key={item.eventId} className="flex justify-between">
              <span>{item.title}</span>
              <span>{formatPercent(item.rate)}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold">Session Fill Rate</h3>
        <div className="mt-4 space-y-3 text-sm text-slate-700">
          {data.sessionFillRate.map((item) => (
            <div key={item.sessionId} className="flex justify-between">
              <span>{item.title}</span>
              <span>{formatPercent(item.fillRate)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
