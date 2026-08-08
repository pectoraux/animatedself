import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import crypto from "crypto";

/**
 * POST /api/admin/create-account — create a real User account from a
 * waitlist entry (admin only).
 *
 * Body: { waitlistId: string }
 *
 * Creates a User with a randomly-generated password (shown to the admin to
 * share with the user), marks the waitlist entry as APPROVED. The password
 * is NOT stored in plaintext — only the hash. The admin sees it once.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { waitlistId } = await req.json();
    if (!waitlistId) {
      return NextResponse.json({ error: "waitlistId required" }, { status: 400 });
    }

    const entry = await db.waitlistEntry.findUnique({ where: { id: waitlistId } });
    if (!entry) {
      return NextResponse.json({ error: "Waitlist entry not found" }, { status: 404 });
    }
    if (entry.status === "APPROVED" && entry.createdUserId) {
      return NextResponse.json({ error: "Already approved" }, { status: 409 });
    }

    // Generate a random password (12 chars, alphanumeric).
    const password = crypto.randomBytes(6).toString("base64url").slice(0, 12);
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await db.user.create({
      data: {
        email: entry.email,
        name: entry.name,
        passwordHash,
        role: "USER",
      },
    });

    await db.waitlistEntry.update({
      where: { id: waitlistId },
      data: {
        status: "APPROVED",
        reviewedAt: new Date(),
        reviewedBy: session.user.email,
        createdUserId: user.id,
      },
    });

    return NextResponse.json({
      ok: true,
      email: entry.email,
      password, // shown once — the admin shares this with the user
      userId: user.id,
    });
  } catch (e) {
    console.error("create-account error", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
