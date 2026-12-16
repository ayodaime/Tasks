import { prisma } from "@/lib/prisma";
import { notifyUser } from "@/lib/notify";

const DUE_SOON_WINDOW_MS = 24 * 60 * 60 * 1000;

// Runs on an interval (see instrumentation.ts) rather than a daily cron —
// there's no external scheduler in this self-hosted setup, and the app
// already runs as a persistent Node process, so an in-process timer is the
// simplest thing that works. Idempotent by design: each task is only ever
// notified once per reminder type for its *current* due date (the
// `*NotifiedAt` columns), so running this every hour instead of once a day
// changes nothing except how soon someone finds out.
export async function runDueDateReminders() {
  const now = new Date();
  const soonCutoff = new Date(now.getTime() + DUE_SOON_WINDOW_MS);

  const overdueTasks = await prisma.task.findMany({
    where: {
      status: { not: "DONE" },
      dueDate: { lt: now },
      overdueNotifiedAt: null,
      assigneeId: { not: null },
    },
    select: { id: true, title: true, assigneeId: true },
  });

  for (const task of overdueTasks) {
    if (!task.assigneeId) continue;
    await notifyUser(task.assigneeId, {
      type: "DUE_OVERDUE",
      message: `"${task.title}" is now overdue`,
      taskId: task.id,
    });
    await prisma.task.update({ where: { id: task.id }, data: { overdueNotifiedAt: now } });
  }

  const dueSoonTasks = await prisma.task.findMany({
    where: {
      status: { not: "DONE" },
      dueDate: { gte: now, lte: soonCutoff },
      dueSoonNotifiedAt: null,
      assigneeId: { not: null },
    },
    select: { id: true, title: true, assigneeId: true },
  });

  for (const task of dueSoonTasks) {
    if (!task.assigneeId) continue;
    await notifyUser(task.assigneeId, {
      type: "DUE_SOON",
      message: `"${task.title}" is due within 24 hours`,
      taskId: task.id,
    });
    await prisma.task.update({ where: { id: task.id }, data: { dueSoonNotifiedAt: now } });
  }

  return { overdueNotified: overdueTasks.length, dueSoonNotified: dueSoonTasks.length };
}
