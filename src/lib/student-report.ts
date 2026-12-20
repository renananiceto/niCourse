import { db } from "@/lib/db";
import { getStudentCourseFilter } from "@/lib/auth-guards";

export interface StudentReportLessonItem {
  id: string;
  moduleTitle: string;
  title: string;
  duration: number | null;
  completed: boolean;
  hasQuiz: boolean;
  quizTitle: string | null;
  quizScore: number | null;
  quizPassed: boolean | null;
}

export interface StudentReportCourseItem {
  id: string;
  title: string;
  modulesCount: number;
  lessonsCount: number;
  completedLessons: number;
  percentage: number;
  totalMinutes: number;
  completedMinutes: number;
  quizzesCount: number;
  quizzesPassed: number;
  lessons: StudentReportLessonItem[];
}

export interface StudentReportQuizAttemptItem {
  id: string;
  quizTitle: string;
  courseTitle: string;
  lessonTitle: string;
  minScore: number;
  score: number;
  passed: boolean;
  createdAt: Date;
}

export interface StudentReportData {
  generatedAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
    status: "ACTIVE" | "BLOCKED";
    companyName: string | null;
    planExpiresAt: Date | null;
    isExpired: boolean;
    createdAt: Date;
    lastWatchedAt: Date | null;
    lastCourseTitle: string | null;
    lastLessonTitle: string | null;
  };
  gamification: {
    points: number;
    level: number;
  };
  summary: {
    totalCourses: number;
    totalLessons: number;
    completedLessons: number;
    pendingLessons: number;
    overallProgress: number;
    totalMinutesAvailable: number;
    completedMinutes: number;
    totalQuizzesInCourses: number;
    totalQuizzesTaken: number;
    quizzesPassed: number;
    quizzesFailed: number;
    approvalRate: number | null;
    averageScore: number | null;
  };
  courses: StudentReportCourseItem[];
  quizHistory: StudentReportQuizAttemptItem[];
}

export async function getStudentReportData(
  userId: string
): Promise<StudentReportData | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      companyId: true,
      company: { select: { name: true } },
      planExpiresAt: true,
      createdAt: true,
      lastWatchedAt: true,
      lastWatchedLesson: {
        select: {
          title: true,
          module: {
            select: {
              course: { select: { title: true } },
            },
          },
        },
      },
      lessonProgress: {
        where: { completed: true },
        select: { lessonId: true },
      },
      quizAttempts: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          quizId: true,
          score: true,
          passed: true,
          createdAt: true,
          quiz: {
            select: {
              title: true,
              minScore: true,
              lesson: {
                select: {
                  title: true,
                  module: {
                    select: {
                      course: { select: { title: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user) return null;

  const courseFilter = getStudentCourseFilter({
    id: user.id,
    companyId: user.companyId,
  });

  const accessibleCourses = await db.course.findMany({
    where: courseFilter,
    orderBy: { title: "asc" },
    select: {
      id: true,
      title: true,
      modules: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          title: true,
          lessons: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              title: true,
              duration: true,
              quiz: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const now = new Date();
  const completedSet = new Set(user.lessonProgress.map((p) => p.lessonId));
  const attemptByQuizId = new Map(user.quizAttempts.map((a) => [a.quizId, a]));

  let totalLessons = 0;
  let completedLessons = 0;
  let totalMinutesAvailable = 0;
  let completedMinutes = 0;
  let totalQuizzesInCourses = 0;

  const courses: StudentReportCourseItem[] = accessibleCourses.map((course) => {
    let cLessons = 0;
    let cCompleted = 0;
    let cTotalMin = 0;
    let cCompletedMin = 0;
    let cQuizzes = 0;
    let cQuizzesPassed = 0;
    const lessons: StudentReportLessonItem[] = [];

    for (const mod of course.modules) {
      for (const lesson of mod.lessons) {
        cLessons++;
        totalLessons++;
        const mins = lesson.duration && lesson.duration > 0 ? lesson.duration : 0;
        cTotalMin += mins;
        totalMinutesAvailable += mins;

        const isDone = completedSet.has(lesson.id);
        if (isDone) {
          cCompleted++;
          completedLessons++;
          cCompletedMin += mins;
          completedMinutes += mins;
        }

        const attempt = lesson.quiz ? attemptByQuizId.get(lesson.quiz.id) : undefined;
        if (lesson.quiz) {
          cQuizzes++;
          totalQuizzesInCourses++;
          if (attempt?.passed) cQuizzesPassed++;
        }

        lessons.push({
          id: lesson.id,
          moduleTitle: mod.title,
          title: lesson.title,
          duration: lesson.duration,
          completed: isDone,
          hasQuiz: Boolean(lesson.quiz),
          quizTitle: lesson.quiz?.title ?? null,
          quizScore: attempt ? attempt.score : null,
          quizPassed: attempt ? attempt.passed : null,
        });
      }
    }

    return {
      id: course.id,
      title: course.title,
      modulesCount: course.modules.length,
      lessonsCount: cLessons,
      completedLessons: cCompleted,
      percentage: cLessons > 0 ? Math.round((cCompleted / cLessons) * 100) : 0,
      totalMinutes: cTotalMin,
      completedMinutes: cCompletedMin,
      quizzesCount: cQuizzes,
      quizzesPassed: cQuizzesPassed,
      lessons,
    };
  });

  const totalQuizzesTaken = user.quizAttempts.length;
  const quizzesPassed = user.quizAttempts.filter((a) => a.passed).length;
  const quizzesFailed = totalQuizzesTaken - quizzesPassed;
  const averageScore =
    totalQuizzesTaken > 0
      ? Math.round(
          (user.quizAttempts.reduce((acc, a) => acc + a.score, 0) / totalQuizzesTaken) * 10
        ) / 10
      : null;

  const points = user.lessonProgress.length * 25 + quizzesPassed * 100;
  const level = Math.floor(points / 150) + 1;

  return {
    generatedAt: now,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      status: user.status,
      companyName: user.company?.name ?? null,
      planExpiresAt: user.planExpiresAt,
      isExpired: Boolean(user.planExpiresAt && user.planExpiresAt <= now),
      createdAt: user.createdAt,
      lastWatchedAt: user.lastWatchedAt,
      lastCourseTitle: user.lastWatchedLesson?.module.course.title ?? null,
      lastLessonTitle: user.lastWatchedLesson?.title ?? null,
    },
    gamification: {
      points,
      level,
    },
    summary: {
      totalCourses: courses.length,
      totalLessons,
      completedLessons,
      pendingLessons: Math.max(0, totalLessons - completedLessons),
      overallProgress:
        totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
      totalMinutesAvailable,
      completedMinutes,
      totalQuizzesInCourses,
      totalQuizzesTaken,
      quizzesPassed,
      quizzesFailed,
      approvalRate:
        totalQuizzesTaken > 0
          ? Math.round((quizzesPassed / totalQuizzesTaken) * 100)
          : null,
      averageScore,
    },
    courses,
    quizHistory: user.quizAttempts.map((a) => ({
      id: a.id,
      quizTitle: a.quiz.title,
      courseTitle: a.quiz.lesson.module.course.title,
      lessonTitle: a.quiz.lesson.title,
      minScore: a.quiz.minScore,
      score: a.score,
      passed: a.passed,
      createdAt: a.createdAt,
    })),
  };
}
