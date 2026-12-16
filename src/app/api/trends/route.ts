import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { taskAccessWhere } from "@/lib/taskAccess";
import { TASK_STATUSES } from "@/lib/constants";

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

// Manager/supervisor/admin only — reuses taskAccessWhere exactly as every
// other task query does, so a manager/supervisor sees their own team's
// numbers and an admin sees everything, with no separate scoping logic
// to get wrong.
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["MANAGER", "SUPERVISOR", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Only managers, supervisors, and admins can view this." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const daysParam = parseInt(searchParams.get("days") || "14", 10);
  const days = [7, 14, 30].includes(daysParam) ? daysParam : 14;

  const now = new Date();
  const rangeStart = new Date(now);
  rangeStart.setUTCDate(rangeStart.getUTCDate() - (days - 1));
  rangeStart.setUTCHours(0, 0, 0, 0);

  const accessWhere = taskAccessWhere(session.user);

  const [completedInRange, createdInRange, statusCounts, overdueCount] = await Promise.all([
    prisma.task.findMany({
      where: { ...accessWhere, status: "DONE", updatedAt: { gte: rangeStart } },
      select: { updatedAt: true },
    }),
    prisma.task.findMany({
      where: { ...accessWhere, createdAt: { gte: rangeStart } },
      select: { createdAt: true },
    }),
    prisma.task.groupBy({ where: accessWhere, by: ["status"], _count: { _all: true } }),
    prisma.task.count({ where: { ...accessWhere, status: { not: "DONE" }, dueDate: { lt: now } } }),
  ]);

  // Bucket by day in JS rather than running one query per day — simpler,
  // and at this app's scale (a company task tracker, not a high-volume
  // system) one query per metric is plenty fast.
  const days_: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(rangeStart);
    d.setUTCDate(d.getUTCDate() + i);
    days_.push(dayKey(d));
  }

  const completedByDay = Object.fromEntries(days_.map((k) => [k, 0]));
  for (const t of completedInRange) {
    const k = dayKey(t.updatedAt);
    if (k in completedByDay) completedByDay[k]++;
  }

  const createdByDay = Object.fromEntries(days_.map((k) => [k, 0]));
  for (const t of createdInRange) {
    const k = dayKey(t.createdAt);
    if (k in createdByDay) createdByDay[k]++;
  }

  const statusBreakdown = Object.fromEntries(TASK_STATUSES.map((s) => [s, 0])) as Record<string, number>;
  for (const row of statusCounts) statusBreakdown[row.status] = row._count._all;

  return NextResponse.json({
    days,
    completed: days_.map((date) => ({ date, count: completedByDay[date] })),
    created: days_.map((date) => ({ date, count: createdByDay[date] })),
    statusBreakdown,
    overdueCount,
  });
}
