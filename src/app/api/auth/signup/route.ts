import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * POST /api/auth/signup — create a waitlist entry (NOT a user account).
 *
 * Sign-up does not create a loginable account. It records the email on a
 * waitlist; the admin reviews and creates real accounts from approved
 * entries via /api/admin/create-account.
 */
export async function POST(req: Request) {
  try {
    const { email, name } = await req.json();
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email required" }, { status: 400 });
    }

    const normalized = email.toLowerCase().trim();

    // Check if already a user
    const existingUser = await db.user.findUnique({ where: { email: normalized } });
    if (existingUser) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    // Check if already on waitlist
    const existingEntry = await db.waitlistEntry.findUnique({ where: { email: normalized } });
    if (existingEntry) {
      if (existingEntry.status === "PENDING") {
        return NextResponse.json({ ok: true, message: "Already on the waitlist" });
      }
      if (existingEntry.status === "APPROVED") {
        return NextResponse.json({ error: "Your account has been approved — check for credentials" }, { status: 409 });
      }
      return NextResponse.json({ error: "This email was rejected" }, { status: 409 });
    }

    await db.waitlistEntry.create({
      data: { email: normalized, name: name || null },
    });

    return NextResponse.json({ ok: true, message: "Added to waitlist" });
  } catch (e) {
    console.error("signup error", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
