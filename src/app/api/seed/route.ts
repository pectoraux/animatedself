import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

/**
 * POST /api/seed — one-time setup: creates the real admin account and demo
 * accounts if they don't exist yet. Idempotent.
 *
 * This is intentionally simple (no auth check) because it only creates
 * accounts that don't exist yet and is meant to be called once during setup.
 * In production you'd protect this or remove it after seeding.
 */
export async function POST() {
  const results: string[] = [];

  // Real admin
  const adminEmail = "ekontetevi@gmail.com";
  const adminPass = "Payswap123456";
  const existingAdmin = await db.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await db.user.create({
      data: {
        email: adminEmail,
        name: "Admin",
        passwordHash: await bcrypt.hash(adminPass, 10),
        role: "ADMIN",
      },
    });
    results.push("Created real admin (ekontetevi@gmail.com)");
  } else {
    results.push("Real admin already exists");
  }

  // Demo user
  const demoUserEmail = "demo@animatedself.app";
  const demoUserPass = "demo1234";
  const existingDemoUser = await db.user.findUnique({ where: { email: demoUserEmail } });
  if (!existingDemoUser) {
    await db.user.create({
      data: {
        email: demoUserEmail,
        name: "Demo User",
        passwordHash: await bcrypt.hash(demoUserPass, 10),
        role: "USER",
      },
    });
    results.push("Created demo user (demo@animatedself.app / demo1234)");
  } else {
    results.push("Demo user already exists");
  }

  // Demo admin
  const demoAdminEmail = "demo-admin@animatedself.app";
  const demoAdminPass = "demo1234";
  const existingDemoAdmin = await db.user.findUnique({ where: { email: demoAdminEmail } });
  if (!existingDemoAdmin) {
    await db.user.create({
      data: {
        email: demoAdminEmail,
        name: "Demo Admin",
        passwordHash: await bcrypt.hash(demoAdminPass, 10),
        role: "ADMIN",
      },
    });
    results.push("Created demo admin (demo-admin@animatedself.app / demo1234)");
  } else {
    results.push("Demo admin already exists");
  }

  return NextResponse.json({ ok: true, results });
}
