import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const { isLifetime, customDate } = await req.json();

    let planExpiresAt = null;

    if (!isLifetime) {
      if (customDate) {
        planExpiresAt = new Date(customDate);
      } else {
        // Default to +30 days if they just uncheck lifetime without a specific date
        const date = new Date();
        date.setDate(date.getDate() + 30);
        planExpiresAt = date;
      }
    }

    const updatedUser = await db.user.update({
      where: { id },
      data: { planExpiresAt }
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("[ADMIN_USERS_PLAN_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
