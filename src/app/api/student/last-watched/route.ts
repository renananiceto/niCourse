import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveStudent, getStudentCourseFilter } from "@/lib/auth-guards";

export async function POST(req: Request) {
  try {
    const { error, user } = await requireActiveStudent();
    if (error || !user) return error;

    const { lessonId } = await req.json();
    if (!lessonId || typeof lessonId !== "string") {
      return new NextResponse("lessonId is required", { status: 400 });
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

    await db.user.update({
      where: { id: user.id },
      data: {
        lastWatchedLessonId: allowedLesson.id,
        lastWatchedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[STUDENT_LAST_WATCHED_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
