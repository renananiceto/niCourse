import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getStudentCourseFilter } from "@/lib/auth-guards";
import {
  StudentDashboardClient,
  type ContinueLesson,
  type DashboardCourse,
  type QuizChartPoint,
} from "@/components/student-dashboard-client";

export const dynamic = "force-dynamic";

export default async function StudentDashboard() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const dbUser = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      role: true,
      status: true,
      planExpiresAt: true,
      companyId: true,
      lastWatchedLessonId: true,
    },
  });

  if (!dbUser) {
    redirect("/login");
  }

  if (dbUser.status === "BLOCKED") {
    redirect("/blocked");
  }

  const courseFilter = getStudentCourseFilter({
    id: dbUser.id,
    companyId: dbUser.companyId,
  });

  const [courses, progressRows, quizAttempts] = await Promise.all([
    db.course.findMany({
      where: courseFilter,
      orderBy: { createdAt: "desc" },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: {
            lessons: {
              orderBy: { order: "asc" },
              select: {
                id: true,
                title: true,
                youtubeUrl: true,
                duration: true,
              },
            },
          },
        },
      },
    }),
    db.lessonProgress.findMany({
      where: { userId: dbUser.id, completed: true },
      select: { lessonId: true },
    }),
    db.quizAttempt.findMany({
      where: { userId: dbUser.id },
      orderBy: { createdAt: "asc" },
      select: {
        score: true,
        passed: true,
        createdAt: true,
      },
    }),
  ]);

  const completedLessonIds = new Set(progressRows.map((p) => p.lessonId));

  let totalLessons = 0;
  let completedInAssignedCourses = 0;
  let continueLesson: ContinueLesson | null = null;
  let firstUncompletedLesson: ContinueLesson | null = null;
  let firstAvailableLesson: ContinueLesson | null = null;

  const dashboardCourses: DashboardCourse[] = courses.map((course) => {
    let cTotal = 0;
    let cCompleted = 0;
    const flatCourseLessons: ContinueLesson[] = [];

    for (const mod of course.modules) {
      for (const lesson of mod.lessons) {
        cTotal++;
        totalLessons++;
        const item: ContinueLesson = {
          courseId: course.id,
          courseTitle: course.title,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          youtubeUrl: lesson.youtubeUrl,
          duration: lesson.duration,
        };
        flatCourseLessons.push(item);

        const isDone = completedLessonIds.has(lesson.id);
        if (isDone) {
          cCompleted++;
          completedInAssignedCourses++;
        } else if (!firstUncompletedLesson) {
          firstUncompletedLesson = item;
        }
        if (!firstAvailableLesson) {
          firstAvailableLesson = item;
        }
      }
    }

    // If this course contains the student's most recently watched lesson, prefer it!
    if (dbUser.lastWatchedLessonId) {
      const idx = flatCourseLessons.findIndex((l) => l.lessonId === dbUser.lastWatchedLessonId);
      if (idx !== -1) {
        const watched = flatCourseLessons[idx];
        if (!completedLessonIds.has(watched.lessonId)) {
          continueLesson = watched;
        } else {
          // If they finished that lesson, point to the next uncompleted lesson in THIS same course
          const nextInCourse =
            flatCourseLessons.slice(idx + 1).find((l) => !completedLessonIds.has(l.lessonId)) ||
            watched;
          continueLesson = nextInCourse;
        }
      }
    }

    return {
      id: course.id,
      title: course.title,
      description: course.description,
      modulesCount: course.modules.length,
      lessonsCount: cTotal,
      completedLessonsCount: cCompleted,
      progressPercentage: cTotal === 0 ? 0 : Math.round((cCompleted / cTotal) * 100),
    };
  });

  const passedQuizzes = quizAttempts.filter((a) => a.passed).length;
  const totalQuizAttempts = quizAttempts.length;
  const averageScore =
    totalQuizAttempts > 0
      ? quizAttempts.reduce((sum, a) => sum + a.score, 0) / totalQuizAttempts
      : 0;

  const points = progressRows.length * 25 + passedQuizzes * 100;
  const level = Math.floor(points / 150) + 1;
  const pointsInLevel = points % 150;
  const levelProgress = Math.round((pointsInLevel / 150) * 100);
  const pointsToNextLevel = 150 - pointsInLevel;

  const quizHistory: QuizChartPoint[] = quizAttempts.slice(-10).map((a) => ({
    label: a.createdAt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
    score: a.score,
    passed: a.passed,
  }));

  return (
    <StudentDashboardClient
      data={{
        userId: dbUser.id,
        userName: dbUser.name,
        points,
        level,
        levelProgress,
        pointsToNextLevel,
        completedLessons: completedInAssignedCourses,
        totalLessons,
        passedQuizzes,
        totalQuizAttempts,
        averageScore,
        courses: dashboardCourses,
        continueLesson: continueLesson || firstUncompletedLesson || firstAvailableLesson,
        quizHistory,
      }}
    />
  );
}
