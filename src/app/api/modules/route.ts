import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { title, courseId } = body;

    if (!title || !courseId) {
      return new NextResponse("Title and courseId are required", { status: 400 });
    }

    // Determine the order
    const lastModule = await db.module.findFirst({
      where: {
        courseId: courseId,
      },
      orderBy: {
        order: "desc",
      },
    });

    const newOrder = lastModule ? lastModule.order + 1 : 1;

    const module = await db.module.create({
      data: {
        title,
        courseId,
        order: newOrder,
      }
    });

    return NextResponse.json(module);
  } catch (error) {
    console.error("[MODULES_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
