import Link from "next/link";
import {
  Users,
  BookOpen,
  Building2,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  UserPlus,
  PlusCircle,
  ArrowRight,
  GraduationCap,
  Activity,
  MailCheck,
  PlayCircle,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { AdminCheckExpiringButton } from "@/components/admin-check-expiring-button";

export const dynamic = "force-dynamic";

function formatRelativeTime(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "agora mesmo";
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "ontem";
  if (diffDays < 30) return `há ${diffDays} dias`;
  return date.toLocaleDateString("pt-BR");
}

function getDaysUntil(date: Date): number {
  return Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export default async function AdminDashboard() {
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const in5Days = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);

  const [
    totalStudents,
    activeStudents,
    blockedStudents,
    studentsWithoutCompany,
    expiringIn5DaysCount,
    expiredStudentsCount,
    companies,
    courses,
    attentionStudents,
    recentWatchers,
    recentQuizAttempts,
    newestStudents,
    quizStats,
    totalCompletedLessons,
    totalLessons,
  ] = await Promise.all([
    db.user.count({ where: { role: "STUDENT" } }),
    db.user.count({ where: { role: "STUDENT", status: "ACTIVE" } }),
    db.user.count({ where: { role: "STUDENT", status: "BLOCKED" } }),
    db.user.count({ where: { role: "STUDENT", companyId: null } }),
    db.user.count({
      where: {
        role: "STUDENT",
        status: "ACTIVE",
        planExpiresAt: { gt: now, lte: in5Days },
      },
    }),
    db.user.count({
      where: {
        role: "STUDENT",
        status: "ACTIVE",
        planExpiresAt: { lte: now },
      },
    }),
    db.company.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            users: true,
            courses: true,
          },
        },
      },
    }),
    db.course.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        allowGeneralAccess: true,
        _count: {
          select: {
            companies: true,
            enrolledUsers: true,
          },
        },
        modules: {
          select: {
            id: true,
            lessons: {
              select: {
                id: true,
                quiz: { select: { id: true } },
                _count: {
                  select: {
                    progress: { where: { completed: true } },
                  },
                },
              },
            },
          },
        },
      },
    }),
    // Students whose plan is already expired or expiring in <= 7 days
    db.user.findMany({
      where: {
        role: "STUDENT",
        planExpiresAt: { lte: in7Days },
      },
      orderBy: { planExpiresAt: "asc" },
      take: 8,
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        planExpiresAt: true,
        expirationNotifiedAt: true,
        company: { select: { name: true } },
      },
    }),
    // Students with recent lesson activity
    db.user.findMany({
      where: {
        role: "STUDENT",
        lastWatchedAt: { not: null },
      },
      orderBy: { lastWatchedAt: "desc" },
      take: 6,
      select: {
        id: true,
        name: true,
        lastWatchedAt: true,
        company: { select: { name: true } },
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
      },
    }),
    // Latest quiz attempts
    db.quizAttempt.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        score: true,
        passed: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
        quiz: {
          select: {
            title: true,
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
    }),
    // Newest students registered
    db.user.findMany({
      where: { role: "STUDENT" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        createdAt: true,
        lastWatchedAt: true,
        company: { select: { name: true } },
        _count: {
          select: {
            lessonProgress: { where: { completed: true } },
            enrolledCourses: true,
          },
        },
      },
    }),
    db.quizAttempt.aggregate({
      _count: { id: true },
      _avg: { score: true },
    }),
    db.lessonProgress.count({ where: { completed: true } }),
    db.lesson.count(),
  ]);

  const passedQuizCount = await db.quizAttempt.count({ where: { passed: true } });
  const totalQuizCount = quizStats._count.id;
  const averageQuizScore = quizStats._avg.score ?? 0;
  const quizApprovalRate =
    totalQuizCount > 0 ? Math.round((passedQuizCount / totalQuizCount) * 100) : 0;

  const courseSummaries = courses.map((course) => {
    let lessonsCount = 0;
    let quizzesCount = 0;
    let completionsCount = 0;

    for (const mod of course.modules) {
      lessonsCount += mod.lessons.length;
      for (const lesson of mod.lessons) {
        if (lesson.quiz) quizzesCount++;
        completionsCount += lesson._count.progress;
      }
    }

    const noAudience =
      !course.allowGeneralAccess &&
      course._count.companies === 0 &&
      course._count.enrolledUsers === 0;

    return {
      id: course.id,
      title: course.title,
      modulesCount: course.modules.length,
      lessonsCount,
      quizzesCount,
      completionsCount,
      companiesCount: course._count.companies,
      enrolledUsersCount: course._count.enrolledUsers,
      allowGeneralAccess: course.allowGeneralAccess,
      needsAttention: lessonsCount === 0 || noAudience,
      attentionReason:
        lessonsCount === 0
          ? "Sem aulas"
          : noAudience
          ? "Sem alunos/empresa"
          : null,
    };
  });

  const coursesNeedingSetup = courseSummaries.filter((c) => c.needsAttention).length;

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto w-full space-y-6 sm:space-y-8 pb-20">
      {/* Header + Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
            Dashboard Admin
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 mt-1">
            Acompanhe vencimentos, engajamento dos alunos, empresas e saúde dos cursos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <AdminCheckExpiringButton />
          <Link
            href="/admin/companies"
            className="inline-flex items-center h-9 px-3.5 rounded-md border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs sm:text-sm font-medium text-zinc-200 transition-colors"
          >
            <Building2 className="h-4 w-4 mr-1.5 text-cyan-400" />
            Empresas
          </Link>
          <Link
            href="/admin/courses/new"
            className="inline-flex items-center h-9 px-3.5 rounded-md border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs sm:text-sm font-medium text-zinc-200 transition-colors"
          >
            <PlusCircle className="h-4 w-4 mr-1.5 text-emerald-400" />
            Novo Curso
          </Link>
          <Link
            href="/admin/users/new"
            className="inline-flex items-center h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-700 text-xs sm:text-sm font-medium text-white transition-colors"
          >
            <UserPlus className="h-4 w-4 mr-1.5" />
            Novo Aluno
          </Link>
        </div>
      </div>

      {/* Urgent Alert Banner */}
      {(expiredStudentsCount > 0 || expiringIn5DaysCount > 0 || coursesNeedingSetup > 0) && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-100 space-y-0.5">
              <p className="font-semibold">Pontos que pedem sua atenção</p>
              <p className="text-xs sm:text-sm text-amber-200/85">
                {[
                  expiredStudentsCount > 0
                    ? `${expiredStudentsCount} aluno(s) com plano expirado`
                    : null,
                  expiringIn5DaysCount > 0
                    ? `${expiringIn5DaysCount} vencendo nos próximos 5 dias`
                    : null,
                  coursesNeedingSetup > 0
                    ? `${coursesNeedingSetup} curso(s) sem aulas ou sem alunos/empresa vinculada`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            </div>
          </div>
          <Link
            href="/admin/users"
            className="inline-flex items-center text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap shrink-0"
          >
            Ver alunos
            <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Total de Alunos</CardTitle>
            <Users className="h-4 w-4 text-indigo-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100">{totalStudents}</div>
            <p className="text-xs text-zinc-500 mt-1">
              <span className="text-emerald-400 font-medium">{activeStudents} ativos</span>
              {" • "}
              <span className={blockedStudents > 0 ? "text-red-400 font-medium" : ""}>
                {blockedStudents} bloqueados
              </span>
            </p>
          </CardContent>
        </Card>

        <Card
          className={`bg-zinc-900 ${
            expiringIn5DaysCount > 0 ? "border-amber-500/40" : "border-zinc-800"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Vencendo em 5 Dias
            </CardTitle>
            <Clock
              className={`h-4 w-4 ${
                expiringIn5DaysCount > 0 ? "text-amber-400" : "text-zinc-500"
              }`}
            />
          </CardHeader>
          <CardContent>
            <div
              className={`text-3xl font-bold ${
                expiringIn5DaysCount > 0 ? "text-amber-300" : "text-zinc-100"
              }`}
            >
              {expiringIn5DaysCount}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {expiredStudentsCount > 0 ? (
                <span className="text-red-400 font-medium">
                  + {expiredStudentsCount} já expirado(s)
                </span>
              ) : (
                "Nenhum plano expirado"
              )}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Empresas Cadastradas
            </CardTitle>
            <Building2 className="h-4 w-4 text-cyan-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100">{companies.length}</div>
            <p className="text-xs text-zinc-500 mt-1">
              {studentsWithoutCompany} aluno(s) sem empresa (individual)
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Cursos & Aulas</CardTitle>
            <BookOpen className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100">{courses.length}</div>
            <p className="text-xs text-zinc-500 mt-1">
              {totalLessons} aula(s) • {totalCompletedLessons} conclusões totais
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Taxa de Aprovação (Quizzes)
            </CardTitle>
            <GraduationCap className="h-4 w-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100">
              {totalQuizCount > 0 ? `${quizApprovalRate}%` : "—"}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {totalQuizCount > 0
                ? `Média ${averageQuizScore.toFixed(1)}/10 em ${totalQuizCount} tentativa(s)`
                : "Nenhuma tentativa registrada ainda"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Alunos Bloqueados
            </CardTitle>
            <ShieldAlert
              className={`h-4 w-4 ${blockedStudents > 0 ? "text-red-400" : "text-zinc-500"}`}
            />
          </CardHeader>
          <CardContent>
            <div
              className={`text-3xl font-bold ${
                blockedStudents > 0 ? "text-red-400" : "text-zinc-100"
              }`}
            >
              {blockedStudents}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              <Link href="/admin/users" className="hover:text-zinc-300 underline-offset-2 hover:underline">
                Gerenciar acessos e bloqueios →
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Plan Expirations + Companies Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Plans Requiring Attention */}
        <Card className="bg-zinc-900 border-zinc-800 xl:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-400" />
                Planos Próximos do Vencimento / Expirados
              </CardTitle>
              <CardDescription className="text-zinc-400 mt-0.5">
                Clique em um aluno para renovar o plano ou gerenciar o acesso.
              </CardDescription>
            </div>
            <Link
              href="/admin/users"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
            >
              Ver todos
            </Link>
          </CardHeader>
          <CardContent>
            {attentionStudents.length === 0 ? (
              <div className="py-8 text-center text-sm text-zinc-500 flex flex-col items-center gap-2">
                <CheckCircle2 className="h-8 w-8 text-emerald-500/70" />
                <p>Tudo em dia! Nenhum aluno com plano vencido ou vencendo nos próximos 7 dias.</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-800">
                {attentionStudents.map((student) => {
                  const exp = student.planExpiresAt!;
                  const days = getDaysUntil(exp);
                  const isExpired = exp.getTime() <= now.getTime();
                  return (
                    <Link
                      key={student.id}
                      href={`/admin/users/${student.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 hover:bg-zinc-800/40 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-zinc-100 truncate">
                            {student.name}
                          </p>
                          {student.company && (
                            <Badge
                              variant="secondary"
                              className="bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-300"
                            >
                              {student.company.name}
                            </Badge>
                          )}
                          {student.status === "BLOCKED" && (
                            <Badge variant="destructive" className="text-[10px]">
                              Bloqueado
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 truncate">{student.email}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {student.expirationNotifiedAt && (
                          <span
                            title={`Avisado em ${student.expirationNotifiedAt.toLocaleDateString("pt-BR")}`}
                            className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full"
                          >
                            <MailCheck className="h-3 w-3" />
                            Avisado
                          </span>
                        )}
                        <Badge
                          className={
                            isExpired
                              ? "bg-red-500/15 text-red-400 border border-red-500/30"
                              : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                          }
                        >
                          {isExpired
                            ? `Expirou (${exp.toLocaleDateString("pt-BR")})`
                            : days <= 1
                            ? "Expira hoje/amanhã"
                            : `Expira em ${days} dias`}
                        </Badge>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Companies Overview */}
        <Card className="bg-zinc-900 border-zinc-800 xl:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Building2 className="h-5 w-5 text-cyan-400" />
                Resumo por Empresa
              </CardTitle>
              <CardDescription className="text-zinc-400 mt-0.5">
                Distribuição de alunos e cursos liberados.
              </CardDescription>
            </div>
            <Link
              href="/admin/companies"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
            >
              Gerenciar
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {companies.length === 0 ? (
              <p className="text-sm text-zinc-500 py-4 text-center">
                Nenhuma empresa cadastrada ainda.
              </p>
            ) : (
              companies.map((company) => (
                <Link
                  key={company.id}
                  href={`/admin/companies/${company.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 hover:border-indigo-500/40 hover:bg-zinc-900/80 px-3.5 py-2.5 transition-colors"
                >
                  <span className="text-sm font-medium text-zinc-200 truncate">
                    {company.name}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-zinc-400 shrink-0">
                    <span>{company._count.users} aluno(s)</span>
                    <span className="text-zinc-600">•</span>
                    <span>{company._count.courses} curso(s)</span>
                  </div>
                </Link>
              ))
            )}

            <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-zinc-700 bg-zinc-950/40 px-3.5 py-2.5">
              <span className="text-sm text-zinc-400">Sem empresa (Individual)</span>
              <span className="text-xs font-medium text-zinc-300 shrink-0">
                {studentsWithoutCompany} aluno(s)
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Recent Activity (Watchers + Quizzes) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Lesson Activity */}
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-400" />
              Atividade Recente nas Aulas
            </CardTitle>
            <CardDescription className="text-zinc-400 mt-0.5">
              Últimos alunos que acessaram uma vídeo-aula.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentWatchers.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">
                Nenhuma atividade recente registrada ainda.
              </p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {recentWatchers.map((w) => (
                  <Link
                    key={w.id}
                    href={`/admin/users/${w.id}`}
                    className="flex items-start justify-between gap-3 py-3 hover:bg-zinc-800/40 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <PlayCircle className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100 truncate">
                          {w.name}
                          {w.company && (
                            <span className="ml-2 text-[11px] font-normal text-zinc-500">
                              ({w.company.name})
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          {w.lastWatchedLesson
                            ? `${w.lastWatchedLesson.title} — ${w.lastWatchedLesson.module.course.title}`
                            : "Aula removida"}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-zinc-500 whitespace-nowrap shrink-0">
                      {w.lastWatchedAt ? formatRelativeTime(w.lastWatchedAt) : ""}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Quiz Attempts */}
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-violet-400" />
              Últimos Exercícios Respondidos
            </CardTitle>
            <CardDescription className="text-zinc-400 mt-0.5">
              Desempenho mais recente dos alunos nos quizzes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentQuizAttempts.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">
                Nenhum exercício respondido ainda.
              </p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {recentQuizAttempts.map((attempt) => (
                  <Link
                    key={attempt.id}
                    href={`/admin/users/${attempt.user.id}`}
                    className="flex items-start justify-between gap-3 py-3 hover:bg-zinc-800/40 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {attempt.passed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100 truncate">
                          {attempt.user.name}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          {attempt.quiz.title} — {attempt.quiz.lesson.module.course.title}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge
                        className={
                          attempt.passed
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : "bg-red-500/15 text-red-400 border border-red-500/30"
                        }
                      >
                        {attempt.score.toFixed(1)}
                      </Badge>
                      <p className="text-[10px] text-zinc-500 mt-0.5">
                        {formatRelativeTime(attempt.createdAt)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 4: Newest Students + Course Health */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Newest Students */}
        <Card className="bg-zinc-900 border-zinc-800 xl:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-indigo-400" />
                Últimos Alunos Cadastrados
              </CardTitle>
              <CardDescription className="text-zinc-400 mt-0.5">
                Verifique rapidamente quem já iniciou os estudos.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {newestStudents.length === 0 ? (
              <p className="text-sm text-zinc-500 py-4 text-center">
                Nenhum aluno cadastrado ainda.
              </p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {newestStudents.map((s) => {
                  const neverStarted = !s.lastWatchedAt && s._count.lessonProgress === 0;
                  return (
                    <Link
                      key={s.id}
                      href={`/admin/users/${s.id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-zinc-800/40 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100 truncate">{s.name}</p>
                        <p className="text-xs text-zinc-500 truncate">
                          {s.company ? s.company.name : "Individual"} •{" "}
                          {formatRelativeTime(s.createdAt)}
                        </p>
                      </div>
                      <Badge
                        variant="secondary"
                        className={
                          neverStarted
                            ? "bg-amber-500/10 text-amber-300 border border-amber-500/20 shrink-0 text-[10px]"
                            : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0 text-[10px]"
                        }
                      >
                        {neverStarted ? "Não iniciou" : `${s._count.lessonProgress} aula(s)`}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Course Health */}
        <Card className="bg-zinc-900 border-zinc-800 xl:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-emerald-400" />
                Visão Geral dos Cursos
              </CardTitle>
              <CardDescription className="text-zinc-400 mt-0.5">
                Estrutura, conclusões e alertas de cursos sem conteúdo ou sem público.
              </CardDescription>
            </div>
            <Link
              href="/admin/courses"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
            >
              Ver cursos
            </Link>
          </CardHeader>
          <CardContent>
            {courseSummaries.length === 0 ? (
              <p className="text-sm text-zinc-500 py-4 text-center">
                Nenhum curso cadastrado ainda.
              </p>
            ) : (
              <div className="space-y-2.5">
                {courseSummaries.map((c) => (
                  <Link
                    key={c.id}
                    href={`/admin/courses/${c.id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 px-4 py-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-zinc-100 truncate">{c.title}</p>
                        {c.attentionReason && (
                          <Badge className="bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px]">
                            {c.attentionReason}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {c.modulesCount} mód. • {c.lessonsCount} aulas • {c.quizzesCount} quiz(zes)
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-zinc-400 shrink-0">
                      <span>{c.completionsCount} conclusões</span>
                      <span className="text-zinc-600">•</span>
                      <span>
                        {c.companiesCount} emp. / {c.enrolledUsersCount} ind.
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
