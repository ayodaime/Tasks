// Next.js calls register() once when the server process starts (both
// `next dev` and `next start`). There's no external cron in this
// self-hosted setup, and the app already runs as a persistent Node
// process on Render rather than a short-lived serverless function, so an
// in-process timer is the simplest way to run a periodic job — no extra
// service, no paid add-on, nothing to configure.
//
// This file stays dependency-free on purpose (just fetch/setTimeout):
// instrumentation.ts is bundled for a restricted runtime that can't
// resolve Node-only packages like web-push's dependencies, so the actual
// due-date-reminder logic lives behind a normal API route instead
// (src/app/api/internal/due-reminders) and this just calls it over loopback.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const CHECK_INTERVAL_MS = 60 * 60 * 1000; // hourly
  const port = process.env.PORT || "3000";
  const url = `http://127.0.0.1:${port}/api/internal/due-reminders`;

  async function tick() {
    try {
      await fetch(url, {
        method: "POST",
        headers: { "x-internal-secret": process.env.NEXTAUTH_SECRET ?? "" },
      });
    } catch (err) {
      console.error("[due-date-reminders] sweep request failed:", err);
    }
  }

  // Run once shortly after boot (so a freshly deployed instance doesn't
  // wait a full hour for its first sweep), then on the interval after that.
  setTimeout(tick, 60 * 1000);
  setInterval(tick, CHECK_INTERVAL_MS);
}
