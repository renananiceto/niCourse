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
    const { title, youtubeUrl, duration, moduleId } = body;

    if (!title || !youtubeUrl || !moduleId) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Determine the order
    const lastLesson = await db.lesson.findFirst({
      where: {
        moduleId: moduleId,
      },
      orderBy: {
        order: "desc",
      },
    });

    const newOrder = lastLesson ? lastLesson.order + 1 : 1;

    const lesson = await db.lesson.create({
      data: {
        title,
        youtubeUrl,
        duration: duration ? parseInt(duration) : 0,
        moduleId,
        order: newOrder,
      }
    });

    return NextResponse.json(lesson);
  } catch (error) {
    console.error("[LESSONS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
