import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;

    const course = await db.course.findUnique({
      where: {
        id,
      },
      include: {
        modules: {
          orderBy: {
            order: "asc"
          },
          include: {
            lessons: {
              orderBy: {
                order: "asc"
              }
            }
          }
        }
      }
    });

    if (!course) {
      return new NextResponse("Course Not Found", { status: 404 });
    }

    return NextResponse.json(course);
  } catch (error) {
    console.error("[COURSE_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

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
    const { title, description } = await req.json();

    const updateData: { title?: string; description?: string | null } = {};
    if (typeof title === "string" && title.trim()) {
      updateData.title = title.trim();
    }
    if (typeof description === "string") {
      updateData.description = description;
    } else if (description === null) {
      updateData.description = null;
    }

    const course = await db.course.update({
      where: {
        id,
      },
      data: updateData,
    });

    return NextResponse.json(course);
  } catch (error) {
    console.error("[COURSE_PATCH]", error);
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
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;

    const deletedCourse = await db.course.delete({
      where: {
        id,
      },
    });

    return NextResponse.json(deletedCourse);
  } catch (error) {
    console.error("[COURSE_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
