import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { token, newPassword } = await req.json();

    if (!token || typeof token !== "string" || token.length < 32) {
      return new NextResponse("Link inválido ou expirado.", { status: 400 });
    }

    if (!newPassword || typeof newPassword !== "string" || newPassword.length < 8) {
      return new NextResponse("A nova senha deve ter no mínimo 8 caracteres.", { status: 400 });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const now = new Date();

    const resetRecord = await db.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        usedAt: true,
        user: { select: { status: true } },
      },
    });

    if (
      !resetRecord ||
      resetRecord.usedAt !== null ||
      resetRecord.expiresAt <= now ||
      resetRecord.user.status === "BLOCKED"
    ) {
      return new NextResponse("Link inválido ou expirado. Solicite um novo link na tela de login.", {
        status: 400,
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await db.$transaction([
      db.user.update({
        where: { id: resetRecord.userId },
        data: { password: hashedPassword },
      }),
      // Mark all pending tokens for this user as used (single-use guarantee)
      db.passwordResetToken.updateMany({
        where: { userId: resetRecord.userId, usedAt: null },
        data: { usedAt: now },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[AUTH_RESET_PASSWORD_POST]", error);
    return new NextResponse("Erro interno ao redefinir a senha.", { status: 500 });
  }
}
