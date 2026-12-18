import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { sendPlanExpiringEmail } from "@/lib/email";

const EXPIRING_WARNING_DAYS = 5;

async function handleExpiringPlansCheck(request: Request) {
  // Allow either Vercel Schedule (Bearer CRON_SECRET) or an authenticated ADMIN
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const isValidCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isValidCron) {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }
  }

  try {
    const now = new Date();
    const warningThreshold = new Date(now.getTime() + EXPIRING_WARNING_DAYS * 24 * 60 * 60 * 1000);

    const expiringStudents = await db.user.findMany({
      where: {
        role: "STUDENT",
        status: "ACTIVE",
        planExpiresAt: {
          gt: now,
          lte: warningThreshold,
        },
        expirationNotifiedAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        planExpiresAt: true,
      },
    });

    let sentCount = 0;
    let failedCount = 0;

    for (const student of expiringStudents) {
      if (!student.planExpiresAt) continue;

      const diffMs = student.planExpiresAt.getTime() - now.getTime();
      const daysRemaining = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

      const result = await sendPlanExpiringEmail({
        to: student.email,
        name: student.name,
        planExpiresAt: student.planExpiresAt,
        daysRemaining,
      });

      if (result.sent) {
        await db.user.update({
          where: { id: student.id },
          data: { expirationNotifiedAt: new Date() },
        });
        sentCount++;
      } else {
        failedCount++;
      }
    }

    return NextResponse.json({
      checked: expiringStudents.length,
      sent: sentCount,
      failed: failedCount,
      warningWindowDays: EXPIRING_WARNING_DAYS,
    });
  } catch (error) {
    console.error("[CRON_EXPIRING_PLANS]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(request: Request) {
  return handleExpiringPlansCheck(request);
}

export async function GET(request: Request) {
  return handleExpiringPlansCheck(request);
}
