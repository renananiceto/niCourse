import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const companies = await db.company.findMany({
      orderBy: { name: "asc" },
      include: {
        courses: {
          select: {
            id: true,
            title: true,
          },
          orderBy: { title: "asc" },
        },
        _count: {
          select: {
            users: true,
            courses: true,
          },
        },
      },
    });

    return NextResponse.json(companies);
  } catch (error) {
    console.error("[ADMIN_COMPANIES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { name, courseIds } = await req.json();

    if (!name || typeof name !== "string" || !name.trim()) {
      return new NextResponse("Nome da empresa é obrigatório", { status: 400 });
    }

    const normalizedName = name.trim();

    const existing = await db.company.findUnique({
      where: { name: normalizedName },
    });

    if (existing) {
      return new NextResponse("Já existe uma empresa com esse nome", { status: 400 });
    }

    const validCourseIds = Array.isArray(courseIds)
      ? courseIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
      : [];

    const company = await db.company.create({
      data: {
        name: normalizedName,
        courses:
          validCourseIds.length > 0
            ? { connect: validCourseIds.map((id) => ({ id })) }
            : undefined,
      },
      include: {
        courses: {
          select: { id: true, title: true },
        },
        _count: {
          select: { users: true, courses: true },
        },
      },
    });

    return NextResponse.json(company, { status: 201 });
  } catch (error) {
    console.error("[ADMIN_COMPANIES_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
