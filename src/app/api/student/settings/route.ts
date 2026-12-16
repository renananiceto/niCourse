import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveStudent } from "@/lib/auth-guards";
import bcrypt from "bcryptjs";

export async function PATCH(req: Request) {
  try {
    const { error, user } = await requireActiveStudent();
    if (error || !user) return error;

    const { currentPassword, newPassword } = await req.json();

    if (!currentPassword || typeof currentPassword !== "string") {
      return new NextResponse("Informe sua senha atual", { status: 400 });
    }

    if (!newPassword || typeof newPassword !== "string" || newPassword.length < 8) {
      return new NextResponse("A nova senha deve ter no mínimo 8 caracteres", { status: 400 });
    }

    const dbUser = await db.user.findUnique({
      where: { id: user.id },
      select: { password: true },
    });

    if (!dbUser?.password) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const validCurrent = await bcrypt.compare(currentPassword, dbUser.password);
    if (!validCurrent) {
      return new NextResponse("Senha atual incorreta", { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await db.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[STUDENT_SETTINGS_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
