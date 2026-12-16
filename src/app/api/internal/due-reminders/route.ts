import { NextResponse } from "next/server";
import { runDueDateReminders } from "@/lib/dueDateReminders";

// Triggered by the in-process timer in src/instrumentation.ts, not by a
// person — the actual sweep logic lives in an ordinary API route (rather
// than inline in instrumentation.ts) because instrumentation.ts gets
// bundled for a runtime that can't resolve web-push's Node-only
// dependencies. A shared-secret header (reusing NEXTAUTH_SECRET, already
// configured) keeps this from being triggerable by anyone who finds the
// URL; running it extra times is harmless either way, since each task is
// only ever reminded once per due date (see dueDateReminders.ts), but
// there's no reason to leave it open.
export async function POST(req: Request) {
  const secret = req.headers.get("x-internal-secret");
  if (!secret || secret !== process.env.NEXTAUTH_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runDueDateReminders();
  return NextResponse.json(result);
}
