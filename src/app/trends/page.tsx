"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import Skeleton from "@/components/Skeleton";
import { BarChart } from "@/components/BarChart";
import { STATUS_LABELS, STATUS_ACCENT, TASK_STATUSES } from "@/lib/constants";

type TrendsData = {
  days: number;
  completed: { date: string; count: number }[];
  created: { date: string; count: number }[];
  statusBreakdown: Record<string, number>;
  overdueCount: number;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function formatDayLabel(iso: string) {
  const d = new Date(`${iso}T00:00:00.000Z`);
  return d.toLocaleDateString(undefined, { month: "numeric", day: "numeric", timeZone: "UTC" });
}

function formatFullDate(iso: string) {
  const d = new Date(`${iso}T00:00:00.000Z`);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
}

export default function TrendsPage() {
  const { data: session } = useSession();
  const [days, setDays] = useState(14);
  const canView = session && ["MANAGER", "SUPERVISOR", "ADMIN"].includes(session.user.role);

  const { data, isLoading } = useSWR<TrendsData>(canView ? `/api/trends?days=${days}` : null, fetcher);

  const totalTasks = data ? Object.values(data.statusBreakdown).reduce((a, b) => a + b, 0) : 0;

  if (session && !canView) {
    return (
      <div className="card p-8 text-center text-sm text-slate-500">
        Trends are available to managers, supervisors, and admins.
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Trends</h1>
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Showing the last</span>
        <select className="input w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>7 days</option>
          <option value={14}>14 days</option>
          <option value={30}>30 days</option>
        </select>
      </div>

      {isLoading && (
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="card space-y-3 p-4">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-28 w-full" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && data && (
        <>
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {TASK_STATUSES.map((status) => (
              <div key={status} className="card relative overflow-hidden p-4">
                <span className={`absolute inset-x-0 top-0 h-1 ${STATUS_ACCENT[status]}`} />
                <p className="text-sm text-slate-500">{STATUS_LABELS[status]}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">
                  {data.statusBreakdown[status] ?? 0}
                </p>
              </div>
            ))}
          </section>

          <section className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Currently overdue</p>
              <p className="text-2xl font-semibold tabular-nums text-red-600 dark:text-red-400">{data.overdueCount}</p>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-4">
              <p className="mb-4 text-sm font-medium text-slate-700 dark:text-slate-300">Completed per day</p>
              <BarChart
                color="bg-brand-500"
                data={data.completed.map((d) => ({
                  label: formatDayLabel(d.date),
                  value: d.count,
                  tooltip: `${formatFullDate(d.date)}: ${d.count} completed`,
                }))}
              />
            </section>

            <section className="card p-4">
              <p className="mb-4 text-sm font-medium text-slate-700 dark:text-slate-300">Created per day</p>
              <BarChart
                color="bg-indigo-400"
                data={data.created.map((d) => ({
                  label: formatDayLabel(d.date),
                  value: d.count,
                  tooltip: `${formatFullDate(d.date)}: ${d.count} created`,
                }))}
              />
            </section>
          </div>

          <section className="card p-4">
            <p className="mb-4 text-sm font-medium text-slate-700 dark:text-slate-300">Current status breakdown</p>
            <BarChart
              height={140}
              showValues
              data={TASK_STATUSES.map((status) => ({
                label: STATUS_LABELS[status],
                value: data.statusBreakdown[status] ?? 0,
                tooltip: `${STATUS_LABELS[status]}: ${data.statusBreakdown[status] ?? 0} of ${totalTasks}`,
                color: STATUS_ACCENT[status],
              }))}
              color="bg-brand-500"
            />
          </section>
        </>
      )}
    </div>
  );
}
