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
    const { name, courseIds } = await req.json();

    const existing = await db.company.findUnique({ where: { id } });
    if (!existing) {
      return new NextResponse("Empresa não encontrada", { status: 404 });
    }

    const updateData: any = {};

    if (typeof name === "string") {
      const normalizedName = name.trim();
      if (!normalizedName) {
        return new NextResponse("Nome da empresa é obrigatório", { status: 400 });
      }
      if (normalizedName !== existing.name) {
        const duplicate = await db.company.findUnique({
          where: { name: normalizedName },
        });
        if (duplicate) {
          return new NextResponse("Já existe outra empresa com esse nome", { status: 400 });
        }
      }
      updateData.name = normalizedName;
    }

    if (Array.isArray(courseIds)) {
      const validCourseIds = courseIds.filter(
        (cid): cid is string => typeof cid === "string" && cid.trim().length > 0
      );
      updateData.courses = {
        set: validCourseIds.map((cid) => ({ id: cid })),
      };
    }

    const updated = await db.company.update({
      where: { id },
      data: updateData,
      include: {
        courses: {
          select: { id: true, title: true },
          orderBy: { title: "asc" },
        },
        _count: {
          select: { users: true, courses: true },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[ADMIN_COMPANY_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { id } = await params;

    await db.company.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ADMIN_COMPANY_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
