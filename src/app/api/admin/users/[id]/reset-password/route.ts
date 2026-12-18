import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { sendTemporaryPasswordEmail } from "@/lib/email";

function generateSecurePassword(length = 10): string {
  const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(length);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += charset[bytes[i] % charset.length];
  }
  return result;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { id } = await params;

    const targetUser = await db.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!targetUser || targetUser.role !== "STUDENT") {
      return new NextResponse("Aluno não encontrado", { status: 404 });
    }

    const rawPassword = generateSecurePassword(10);
    const hashedPassword = await bcrypt.hash(rawPassword, 12);

    await db.$transaction([
      db.user.update({
        where: { id: targetUser.id },
        data: { password: hashedPassword },
      }),
      // Invalidate any pending password reset tokens
      db.passwordResetToken.updateMany({
        where: { userId: targetUser.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
    ]);

    const emailResult = await sendTemporaryPasswordEmail({
      to: targetUser.email,
      name: targetUser.name,
      password: rawPassword,
    });

    return NextResponse.json({
      success: true,
      emailSent: emailResult.sent,
      generatedPassword: rawPassword,
    });
  } catch (error) {
    console.error("[ADMIN_USER_RESET_PASSWORD_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
