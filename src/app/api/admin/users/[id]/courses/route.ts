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
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { id } = await params;
    const { courseIds } = await req.json();

    if (!Array.isArray(courseIds)) {
      return new NextResponse("courseIds deve ser uma lista", { status: 400 });
    }

    const targetUser = await db.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!targetUser || targetUser.role !== "STUDENT") {
      return new NextResponse("Aluno não encontrado", { status: 404 });
    }

    const validCourseIds = courseIds.filter(
      (cid): cid is string => typeof cid === "string" && cid.trim().length > 0
    );

    const updated = await db.user.update({
      where: { id },
      data: {
        enrolledCourses: {
          set: validCourseIds.map((cid) => ({ id: cid })),
        },
      },
      select: {
        id: true,
        enrolledCourses: {
          select: { id: true, title: true },
          orderBy: { title: "asc" },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[ADMIN_USER_COURSES_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
