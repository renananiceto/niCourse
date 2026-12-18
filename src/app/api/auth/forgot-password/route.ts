import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { sendPasswordResetLinkEmail } from "@/lib/email";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://ni-course.vercel.app").replace(/\/$/, "");
const GENERIC_MESSAGE =
  "Se este e-mail estiver cadastrado, enviaremos um link seguro para redefinir sua senha.";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json({ message: GENERIC_MESSAGE });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ message: GENERIC_MESSAGE });
    }

    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, email: true, status: true },
    });

    // Always return the same generic response to prevent account enumeration
    if (!user || user.status === "BLOCKED") {
      return NextResponse.json({ message: GENERIC_MESSAGE });
    }

    // Rate limit: 1 reset email per 2 minutes per user
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const recentToken = await db.passwordResetToken.findFirst({
      where: {
        userId: user.id,
        createdAt: { gt: twoMinutesAgo },
      },
      select: { id: true },
    });

    if (recentToken) {
      return NextResponse.json({ message: GENERIC_MESSAGE });
    }

    // Generate cryptographically secure 256-bit token; store ONLY its SHA-256 hash in DB
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await db.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    const resetUrl = `${APP_URL}/reset-password?token=${rawToken}`;

    await sendPasswordResetLinkEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    return NextResponse.json({ message: GENERIC_MESSAGE });
  } catch (error) {
    console.error("[AUTH_FORGOT_PASSWORD_POST]", error);
    return NextResponse.json({ message: GENERIC_MESSAGE });
  }
}
