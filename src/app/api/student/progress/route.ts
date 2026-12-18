import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveStudent, getStudentCourseFilter } from "@/lib/auth-guards";

export async function POST(req: Request) {
  try {
    const { error, user } = await requireActiveStudent();
    if (error || !user) return error;

    const body = await req.json();
    const { lessonId, isCompleted } = body;

    if (!lessonId || typeof lessonId !== "string" || typeof isCompleted !== "boolean") {
      return new NextResponse("lessonId and isCompleted are required", { status: 400 });
    }

    const allowedLesson = await db.lesson.findFirst({
      where: {
        id: lessonId,
        module: {
          course: getStudentCourseFilter(user),
        },
      },
      select: { id: true },
    });

    if (!allowedLesson) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    // Upsert the progress record
    const progress = await db.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: user.id,
          lessonId: lessonId
        }
      },
      update: {
        completed: isCompleted
      },
      create: {
        userId: user.id,
        lessonId: lessonId,
        completed: isCompleted
      }
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error("[PROGRESS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
