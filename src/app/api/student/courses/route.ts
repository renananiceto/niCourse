import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/auth';

export async function GET(req: Request) {
  try {
    const session = await auth();
    
    if (!session || session.user.role !== 'STUDENT') {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const courses = await db.course.findMany({
      include: {
        modules: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' },
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const progress = await db.lessonProgress.findMany({
      where: { userId: session.user.id }
    });
    const completedLessonIds = new Set(progress.filter(p => p.completed).map(p => p.lessonId));

    const coursesWithProgress = courses.map(course => {
      let totalLessons = 0;
      let completedLessons = 0;

      course.modules.forEach(module => {
        module.lessons.forEach(lesson => {
          totalLessons++;
          if (completedLessonIds.has(lesson.id)) {
            completedLessons++;
          }
        });
      });

      const progressPercentage = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

      return {
        ...course,
        progressPercentage
      };
    });

    return NextResponse.json(coursesWithProgress);
  } catch (error) {
    console.error("[STUDENT_COURSES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
