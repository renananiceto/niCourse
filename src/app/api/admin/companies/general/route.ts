import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const [userCount, courses] = await Promise.all([
      db.user.count({
        where: { role: "STUDENT", companyId: null },
      }),
      db.course.findMany({
        where: { allowGeneralAccess: true },
        select: { id: true, title: true },
        orderBy: { title: "asc" },
      }),
    ]);

    return NextResponse.json({ userCount, courses });
  } catch (error) {
    console.error("[ADMIN_COMPANIES_GENERAL_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { courseIds } = await req.json();

    if (!Array.isArray(courseIds)) {
      return new NextResponse("courseIds deve ser uma lista", { status: 400 });
    }

    const validCourseIds = courseIds.filter(
      (id): id is string => typeof id === "string" && id.trim().length > 0
    );

    await db.$transaction([
      db.course.updateMany({
        where: { id: { notIn: validCourseIds } },
        data: { allowGeneralAccess: false },
      }),
      ...(validCourseIds.length > 0
        ? [
            db.course.updateMany({
              where: { id: { in: validCourseIds } },
              data: { allowGeneralAccess: true },
            }),
          ]
        : []),
    ]);

    const [userCount, courses] = await Promise.all([
      db.user.count({
        where: { role: "STUDENT", companyId: null },
      }),
      db.course.findMany({
        where: { allowGeneralAccess: true },
        select: { id: true, title: true },
        orderBy: { title: "asc" },
      }),
    ]);

    return NextResponse.json({ userCount, courses });
  } catch (error) {
    console.error("[ADMIN_COMPANIES_GENERAL_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
