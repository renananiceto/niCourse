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

    // 1. Fetch User Base Data
    const user = await db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        planExpiresAt: true,
        companyId: true,
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        enrolledCourses: {
          select: {
            id: true,
            title: true,
          },
          orderBy: { title: "asc" },
        },
        createdAt: true,
      }
    });

    if (!user) {
      return new NextResponse("User Not Found", { status: 404 });
    }

    // 2. Fetch Total Platform Metrics
    const totalLessons = await db.lesson.count();
    const completedLessons = await db.lessonProgress.count({
      where: { userId: id, completed: true }
    });

    const platformProgressPercentage = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

    // 3. Fetch Quiz Metrics
    const quizAttempts = await db.quizAttempt.findMany({
      where: { userId: id },
      include: {
        quiz: {
          include: {
            lesson: {
              include: {
                module: {
                  include: { course: true }
                }
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const totalQuizzesTaken = quizAttempts.length;
    
    // Average score calculation
    let averageScore = 0;
    if (totalQuizzesTaken > 0) {
      const sum = quizAttempts.reduce((acc, attempt) => acc + attempt.score, 0);
      averageScore = Math.round((sum / totalQuizzesTaken) * 10) / 10;
    }

    // 4. Fetch Course-specific progress
    const courses = await db.course.findMany({
      include: {
        modules: {
          include: {
            lessons: true
          }
        }
      }
    });

    const studentProgress = await db.lessonProgress.findMany({
      where: { userId: id, completed: true }
    });
    const completedLessonIds = new Set(studentProgress.map(p => p.lessonId));

    const courseProgress = courses.map(course => {
      let cTotal = 0;
      let cCompleted = 0;
      course.modules.forEach(m => {
        m.lessons.forEach(l => {
          cTotal++;
          if (completedLessonIds.has(l.id)) cCompleted++;
        });
      });
      return {
        id: course.id,
        title: course.title,
        totalLessons: cTotal,
        completedLessons: cCompleted,
        percentage: cTotal === 0 ? 0 : Math.round((cCompleted / cTotal) * 100)
      };
    });

    return NextResponse.json({
      user,
      metrics: {
        platformProgressPercentage,
        completedLessons,
        totalLessons,
        averageScore,
        totalQuizzesTaken
      },
      courseProgress,
      quizHistory: quizAttempts
    });

  } catch (error) {
    console.error("[USER_DETAILS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
