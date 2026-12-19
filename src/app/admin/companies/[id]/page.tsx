import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Users,
  BookOpen,
  GraduationCap,
  CheckCircle2,
  Clock,
  Activity,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getCompanyReportData } from "@/lib/company-report";
import { CompanyReportActions } from "@/components/company-report-actions";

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

export default async function AdminCompanyProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getCompanyReportData(id);

  if (!report) {
    notFound();
  }

  const { company, summary, courses, students, generatedAt } = report;

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto w-full space-y-6 sm:space-y-8 pb-20 print:bg-white print:text-zinc-900 print:p-6">
      {/* Header */}
      <div className="space-y-4">
        <Link
          href="/admin/companies"
          className="inline-flex items-center text-sm text-zinc-400 hover:text-zinc-100 transition-colors print:hidden"
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Voltar para Empresas
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shrink-0">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100 print:text-zinc-900">
                  {company.name}
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 print:text-zinc-600 mt-0.5">
                  Cadastrada em {company.createdAt.toLocaleDateString("pt-BR")} • Relatório atualizado em{" "}
                  {generatedAt.toLocaleString("pt-BR")}
                </p>
              </div>
            </div>
          </div>

          <CompanyReportActions companyId={company.id} companyName={company.name} />
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="bg-zinc-900 border-zinc-800 print:bg-zinc-50 print:border-zinc-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 print:text-zinc-600">
              Total de Alunos
            </CardTitle>
            <Users className="h-4 w-4 text-indigo-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100 print:text-zinc-900">
              {summary.totalStudents}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              <span className="text-emerald-400 print:text-emerald-700 font-medium">
                {summary.activeStudents} ativos
              </span>
              {" • "}
              {summary.blockedStudents} bloq.
              {summary.expiredStudents > 0 && (
                <span className="text-red-400 print:text-red-700 font-medium">
                  {" "}• {summary.expiredStudents} expirado(s)
                </span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 print:bg-zinc-50 print:border-zinc-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 print:text-zinc-600">
              Taxa de Aprovação
            </CardTitle>
            <GraduationCap className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100 print:text-zinc-900">
              {summary.overallApprovalRate !== null ? `${summary.overallApprovalRate}%` : "—"}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {summary.totalQuizAttempts > 0
                ? `${summary.totalQuizzesPassed}/${summary.totalQuizAttempts} aprovados • Média ${summary.overallAverageScore?.toFixed(1)}/10`
                : "Nenhuma avaliação realizada ainda"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 print:bg-zinc-50 print:border-zinc-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 print:text-zinc-600">
              Progresso Médio Geral
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-cyan-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100 print:text-zinc-900">
              {summary.avgProgressPercentage}%
            </div>
            <Progress
              value={summary.avgProgressPercentage}
              className="h-1.5 mt-2 bg-zinc-800 print:bg-zinc-200 [&>div]:bg-cyan-400"
            />
            <p className="text-xs text-zinc-500 mt-1.5">
              {summary.totalLessonCompletions} aulas concluídas no total
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 print:bg-zinc-50 print:border-zinc-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 print:text-zinc-600">
              Ativos nos Últimos 7 Dias
            </CardTitle>
            <Activity className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100 print:text-zinc-900">
              {summary.studentsActiveLast7Days}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {summary.totalStudents > 0
                ? `${Math.round((summary.studentsActiveLast7Days / summary.totalStudents) * 100)}% do total da empresa`
                : "Sem alunos vinculados"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 print:bg-zinc-50 print:border-zinc-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 print:text-zinc-600">
              Cursos Liberados
            </CardTitle>
            <BookOpen className="h-4 w-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-100 print:text-zinc-900">
              {summary.totalCourses}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {summary.totalLessons} aula(s) • {summary.totalQuizzes} quiz(zes)
            </p>
          </CardContent>
        </Card>

        <Card
          className={`bg-zinc-900 print:bg-zinc-50 print:border-zinc-300 ${
            summary.studentsNotStarted > 0 ? "border-amber-500/40" : "border-zinc-800"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 print:text-zinc-600">
              Ainda Não Iniciaram
            </CardTitle>
            {summary.studentsNotStarted > 0 ? (
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            )}
          </CardHeader>
          <CardContent>
            <div
              className={`text-3xl font-bold ${
                summary.studentsNotStarted > 0
                  ? "text-amber-300 print:text-amber-700"
                  : "text-zinc-100 print:text-zinc-900"
              }`}
            >
              {summary.studentsNotStarted}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {summary.studentsStarted} aluno(s) já iniciaram os estudos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Course-by-course Performance */}
      <Card className="bg-zinc-900 border-zinc-800 print:bg-white print:border-zinc-300">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 text-zinc-100 print:text-zinc-900">
            <BookOpen className="h-5 w-5 text-indigo-400" />
            Desempenho por Curso Liberado
          </CardTitle>
          <CardDescription className="text-zinc-400 print:text-zinc-600">
            Engajamento, conclusão e taxa de aprovação dos alunos da empresa em cada curso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {courses.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">
              Nenhum curso liberado para esta empresa ainda.
            </p>
          ) : (
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800 print:border-zinc-300">
                    <TableHead className="text-zinc-400 print:text-zinc-700">Curso</TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700 text-center">
                      Estrutura
                    </TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700 text-center">
                      Iniciaram / Concluíram
                    </TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700 min-w-[160px]">
                      Progresso Médio
                    </TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700 text-right">
                      Taxa de Aprovação
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.map((c) => (
                    <TableRow
                      key={c.id}
                      className="border-zinc-800 hover:bg-zinc-800/40 print:border-zinc-200"
                    >
                      <TableCell className="font-medium text-zinc-100 print:text-zinc-900">
                        <Link
                          href={`/admin/courses/${c.id}`}
                          className="hover:text-indigo-400 transition-colors"
                        >
                          {c.title}
                        </Link>
                      </TableCell>
                      <TableCell className="text-center text-xs text-zinc-400 print:text-zinc-600">
                        {c.modulesCount} mód. • {c.lessonsCount} aulas • {c.quizzesCount} quiz
                      </TableCell>
                      <TableCell className="text-center text-xs text-zinc-300 print:text-zinc-700">
                        {c.studentsStarted} / {c.studentsCompleted} de {summary.totalStudents}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress
                            value={c.avgProgressPercentage}
                            className="h-2 bg-zinc-800 print:bg-zinc-200 [&>div]:bg-indigo-500 flex-1"
                          />
                          <span className="text-xs font-semibold text-zinc-200 print:text-zinc-800 w-9 text-right">
                            {c.avgProgressPercentage}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {c.quizApprovalRate !== null ? (
                          <div className="inline-flex flex-col items-end">
                            <Badge
                              className={
                                c.quizApprovalRate >= 70
                                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 print:text-emerald-800"
                                  : "bg-amber-500/15 text-amber-300 border border-amber-500/30 print:text-amber-800"
                              }
                            >
                              {c.quizApprovalRate}%
                            </Badge>
                            <span className="text-[10px] text-zinc-500 mt-0.5">
                              Média {c.quizAverageScore?.toFixed(1)}/10 ({c.quizPassedCount}/
                              {c.quizAttemptsCount})
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-500">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed Students Table */}
      <Card className="bg-zinc-900 border-zinc-800 print:bg-white print:border-zinc-300">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg flex items-center gap-2 text-zinc-100 print:text-zinc-900">
              <Users className="h-5 w-5 text-cyan-400" />
              Alunos da Empresa ({students.length})
            </CardTitle>
            <CardDescription className="text-zinc-400 print:text-zinc-600">
              Último curso/aula acessado, data da última visualização, progresso e taxa de aprovação.
            </CardDescription>
          </div>
          <Link
            href="/admin/users/new"
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300 print:hidden"
          >
            + Cadastrar novo aluno
          </Link>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <p className="text-sm text-zinc-500 py-8 text-center">
              Nenhum aluno vinculado a esta empresa ainda.
            </p>
          ) : (
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800 print:border-zinc-300">
                    <TableHead className="text-zinc-400 print:text-zinc-700">Aluno</TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700">Status</TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700 min-w-[140px]">
                      Progresso
                    </TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700 min-w-[180px]">
                      Último Curso / Aula
                    </TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700">
                      Última Visualização
                    </TableHead>
                    <TableHead className="text-zinc-400 print:text-zinc-700 text-right">
                      Taxa de Aprovação
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((s) => (
                    <TableRow
                      key={s.id}
                      className="border-zinc-800 hover:bg-zinc-800/40 print:border-zinc-200"
                    >
                      <TableCell>
                        <Link
                          href={`/admin/users/${s.id}`}
                          className="block group"
                        >
                          <p className="text-sm font-medium text-zinc-100 group-hover:text-indigo-400 print:text-zinc-900 transition-colors">
                            {s.name}
                          </p>
                          <p className="text-xs text-zinc-500">{s.email}</p>
                        </Link>
                      </TableCell>
                      <TableCell>
                        {s.status === "BLOCKED" ? (
                          <Badge variant="destructive" className="text-[11px]">
                            Bloqueado
                          </Badge>
                        ) : s.isExpired ? (
                          <Badge className="bg-red-500/15 text-red-400 border border-red-500/30 text-[11px] print:text-red-800">
                            Expirado
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] print:text-emerald-800">
                            Ativo
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-400 print:text-zinc-600">
                              {s.completedLessons}/{s.totalLessons}
                            </span>
                            <span className="font-semibold text-zinc-200 print:text-zinc-800">
                              {s.overallProgress}%
                            </span>
                          </div>
                          <Progress
                            value={s.overallProgress}
                            className="h-1.5 bg-zinc-800 print:bg-zinc-200 [&>div]:bg-emerald-500"
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        {s.lastCourseTitle ? (
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-zinc-200 print:text-zinc-800 truncate max-w-[220px]">
                              {s.lastCourseTitle}
                            </p>
                            <p className="text-[11px] text-zinc-500 truncate max-w-[220px]">
                              {s.lastLessonTitle}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-500 italic">Ainda não acessou</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {s.lastWatchedAt ? (
                          <div className="text-xs">
                            <p className="text-zinc-200 print:text-zinc-800 font-medium whitespace-nowrap">
                              {s.lastWatchedAt.toLocaleDateString("pt-BR")}
                            </p>
                            <p className="text-[11px] text-zinc-500 flex items-center gap-1 whitespace-nowrap">
                              <Clock className="h-3 w-3" />
                              {s.lastWatchedAt.toLocaleTimeString("pt-BR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}{" "}
                              ({formatRelativeTime(s.lastWatchedAt)})
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-500">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {s.approvalRate !== null ? (
                          <div className="inline-flex flex-col items-end">
                            <Badge
                              className={
                                s.approvalRate >= 70
                                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 print:text-emerald-800"
                                  : "bg-red-500/15 text-red-400 border border-red-500/30 print:text-red-800"
                              }
                            >
                              {s.approvalRate}%
                            </Badge>
                            <span className="text-[10px] text-zinc-500 mt-0.5 whitespace-nowrap">
                              {s.quizzesPassed}/{s.totalQuizzesTaken} • Média{" "}
                              {s.averageScore?.toFixed(1)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-500">Sem testes</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
