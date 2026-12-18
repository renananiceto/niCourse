import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireActiveStudent, getStudentCourseFilter } from '@/lib/auth-guards';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error, user } = await requireActiveStudent();
    if (error || !user) return error;

    const resolvedParams = await params;
    const { completed } = await req.json();

    if (typeof completed !== 'boolean') {
      return new NextResponse("Invalid payload", { status: 400 });
    }

    const allowedLesson = await db.lesson.findFirst({
      where: {
        id: resolvedParams.id,
        module: {
          course: getStudentCourseFilter(user),
        },
      },
      select: { id: true },
    });

    if (!allowedLesson) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const progress = await db.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: user.id,
          lessonId: resolvedParams.id
        }
      },
      update: { completed },
      create: {
        userId: user.id,
        lessonId: resolvedParams.id,
        completed
      }
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error("[STUDENT_LESSON_PROGRESS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
