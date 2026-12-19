import { db } from "@/lib/db";

export interface CompanyCourseSummary {
  id: string;
  title: string;
  modulesCount: number;
  lessonsCount: number;
  quizzesCount: number;
  studentsStarted: number;
  studentsCompleted: number;
  avgProgressPercentage: number;
  quizAttemptsCount: number;
  quizPassedCount: number;
  quizApprovalRate: number | null;
  quizAverageScore: number | null;
}

export interface CompanyStudentCourseProgress {
  courseId: string;
  courseTitle: string;
  completedLessons: number;
  totalLessons: number;
  percentage: number;
}

export interface CompanyStudentSummary {
  id: string;
  name: string;
  email: string;
  status: "ACTIVE" | "BLOCKED";
  planExpiresAt: Date | null;
  isExpired: boolean;
  createdAt: Date;
  lastWatchedAt: Date | null;
  lastCourseTitle: string | null;
  lastLessonTitle: string | null;
  completedLessons: number;
  totalLessons: number;
  overallProgress: number;
  totalQuizzesTaken: number;
  quizzesPassed: number;
  approvalRate: number | null;
  averageScore: number | null;
  coursesBreakdown: CompanyStudentCourseProgress[];
}

export interface CompanyReportData {
  company: {
    id: string;
    name: string;
    createdAt: Date;
  };
  generatedAt: Date;
  summary: {
    totalStudents: number;
    activeStudents: number;
    blockedStudents: number;
    expiredStudents: number;
    studentsStarted: number;
    studentsNotStarted: number;
    studentsActiveLast7Days: number;
    totalCourses: number;
    totalLessons: number;
    totalQuizzes: number;
    totalLessonCompletions: number;
    avgProgressPercentage: number;
    totalQuizAttempts: number;
    totalQuizzesPassed: number;
    overallApprovalRate: number | null;
    overallAverageScore: number | null;
  };
  courses: CompanyCourseSummary[];
  students: CompanyStudentSummary[];
}

export async function getCompanyReportData(
  companyId: string
): Promise<CompanyReportData | null> {
  const company = await db.company.findUnique({
    where: { id: companyId },
    select: {
      id: true,
      name: true,
      createdAt: true,
      courses: {
        orderBy: { title: "asc" },
        select: {
          id: true,
          title: true,
          modules: {
            select: {
              id: true,
              lessons: {
                select: {
                  id: true,
                  quiz: { select: { id: true } },
                },
              },
            },
          },
        },
      },
      users: {
        where: { role: "STUDENT" },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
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
            select: {
              quizId: true,
              score: true,
              passed: true,
            },
          },
        },
      },
    },
  });

  if (!company) return null;

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // Pre-compute lesson & quiz sets per course
  const courseMeta = company.courses.map((course) => {
    const lessonIds = new Set<string>();
    const quizIds = new Set<string>();
    for (const mod of course.modules) {
      for (const lesson of mod.lessons) {
        lessonIds.add(lesson.id);
        if (lesson.quiz) quizIds.add(lesson.quiz.id);
      }
    }
    return {
      id: course.id,
      title: course.title,
      modulesCount: course.modules.length,
      lessonIds,
      quizIds,
    };
  });

  const allAssignedLessonIds = new Set<string>();
  const allAssignedQuizIds = new Set<string>();
  for (const cm of courseMeta) {
    cm.lessonIds.forEach((lid) => allAssignedLessonIds.add(lid));
    cm.quizIds.forEach((qid) => allAssignedQuizIds.add(qid));
  }

  const totalLessons = allAssignedLessonIds.size;
  const totalQuizzes = allAssignedQuizIds.size;

  // Per-student metrics
  let activeStudents = 0;
  let blockedStudents = 0;
  let expiredStudents = 0;
  let studentsStarted = 0;
  let studentsActiveLast7Days = 0;
  let totalLessonCompletions = 0;
  let totalQuizAttempts = 0;
  let totalQuizzesPassed = 0;
  let totalQuizScoreSum = 0;
  let sumProgressPct = 0;

  const students: CompanyStudentSummary[] = company.users.map((student) => {
    const isExpired = Boolean(student.planExpiresAt && student.planExpiresAt <= now);
    if (student.status === "BLOCKED") blockedStudents++;
    else activeStudents++;
    if (isExpired) expiredStudents++;
    if (student.lastWatchedAt && student.lastWatchedAt >= sevenDaysAgo) {
      studentsActiveLast7Days++;
    }

    const completedSet = new Set(student.lessonProgress.map((p) => p.lessonId));

    let completedInCompany = 0;
    for (const lid of allAssignedLessonIds) {
      if (completedSet.has(lid)) completedInCompany++;
    }
    totalLessonCompletions += completedInCompany;

    if (completedInCompany > 0 || student.lastWatchedAt) {
      studentsStarted++;
    }

    const overallProgress =
      totalLessons > 0 ? Math.round((completedInCompany / totalLessons) * 100) : 0;
    sumProgressPct += overallProgress;

    const coursesBreakdown: CompanyStudentCourseProgress[] = courseMeta.map((cm) => {
      let cDone = 0;
      for (const lid of cm.lessonIds) {
        if (completedSet.has(lid)) cDone++;
      }
      const cTotal = cm.lessonIds.size;
      return {
        courseId: cm.id,
        courseTitle: cm.title,
        completedLessons: cDone,
        totalLessons: cTotal,
        percentage: cTotal > 0 ? Math.round((cDone / cTotal) * 100) : 0,
      };
    });

    // Quiz metrics scoped to company courses (if company has courses assigned; otherwise all attempts)
    const relevantAttempts =
      allAssignedQuizIds.size > 0
        ? student.quizAttempts.filter((a) => allAssignedQuizIds.has(a.quizId))
        : student.quizAttempts;

    const taken = relevantAttempts.length;
    const passed = relevantAttempts.filter((a) => a.passed).length;
    const scoreSum = relevantAttempts.reduce((acc, a) => acc + a.score, 0);

    totalQuizAttempts += taken;
    totalQuizzesPassed += passed;
    totalQuizScoreSum += scoreSum;

    return {
      id: student.id,
      name: student.name,
      email: student.email,
      status: student.status,
      planExpiresAt: student.planExpiresAt,
      isExpired,
      createdAt: student.createdAt,
      lastWatchedAt: student.lastWatchedAt,
      lastCourseTitle: student.lastWatchedLesson?.module.course.title ?? null,
      lastLessonTitle: student.lastWatchedLesson?.title ?? null,
      completedLessons: completedInCompany,
      totalLessons,
      overallProgress,
      totalQuizzesTaken: taken,
      quizzesPassed: passed,
      approvalRate: taken > 0 ? Math.round((passed / taken) * 100) : null,
      averageScore: taken > 0 ? Math.round((scoreSum / taken) * 10) / 10 : null,
      coursesBreakdown,
    };
  });

  // Per-course metrics
  const courses: CompanyCourseSummary[] = courseMeta.map((cm) => {
    let cStarted = 0;
    let cCompleted = 0;
    let cProgressSum = 0;
    let cAttempts = 0;
    let cPassed = 0;
    let cScoreSum = 0;

    for (const s of students) {
      const breakdown = s.coursesBreakdown.find((b) => b.courseId === cm.id);
      if (breakdown) {
        if (breakdown.completedLessons > 0) cStarted++;
        if (breakdown.totalLessons > 0 && breakdown.completedLessons === breakdown.totalLessons) {
          cCompleted++;
        }
        cProgressSum += breakdown.percentage;
      }
    }

    for (const rawStudent of company.users) {
      for (const a of rawStudent.quizAttempts) {
        if (cm.quizIds.has(a.quizId)) {
          cAttempts++;
          if (a.passed) cPassed++;
          cScoreSum += a.score;
        }
      }
    }

    return {
      id: cm.id,
      title: cm.title,
      modulesCount: cm.modulesCount,
      lessonsCount: cm.lessonIds.size,
      quizzesCount: cm.quizIds.size,
      studentsStarted: cStarted,
      studentsCompleted: cCompleted,
      avgProgressPercentage:
        students.length > 0 ? Math.round(cProgressSum / students.length) : 0,
      quizAttemptsCount: cAttempts,
      quizPassedCount: cPassed,
      quizApprovalRate: cAttempts > 0 ? Math.round((cPassed / cAttempts) * 100) : null,
      quizAverageScore: cAttempts > 0 ? Math.round((cScoreSum / cAttempts) * 10) / 10 : null,
    };
  });

  const totalStudents = students.length;

  return {
    company: {
      id: company.id,
      name: company.name,
      createdAt: company.createdAt,
    },
    generatedAt: now,
    summary: {
      totalStudents,
      activeStudents,
      blockedStudents,
      expiredStudents,
      studentsStarted,
      studentsNotStarted: Math.max(0, totalStudents - studentsStarted),
      studentsActiveLast7Days,
      totalCourses: company.courses.length,
      totalLessons,
      totalQuizzes,
      totalLessonCompletions,
      avgProgressPercentage:
        totalStudents > 0 ? Math.round(sumProgressPct / totalStudents) : 0,
      totalQuizAttempts,
      totalQuizzesPassed,
      overallApprovalRate:
        totalQuizAttempts > 0
          ? Math.round((totalQuizzesPassed / totalQuizAttempts) * 100)
          : null,
      overallAverageScore:
        totalQuizAttempts > 0
          ? Math.round((totalQuizScoreSum / totalQuizAttempts) * 10) / 10
          : null,
    },
    courses,
    students,
  };
}
