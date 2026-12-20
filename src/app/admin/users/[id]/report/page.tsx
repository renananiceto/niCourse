import { notFound } from "next/navigation";
import { getStudentReportData } from "@/lib/student-report";
import { PrintReportToolbar } from "@/components/print-report-toolbar";

export const dynamic = "force-dynamic";

function formatMinutes(totalMinutes: number): string {
  if (!totalMinutes || totalMinutes <= 0) return "0 min";
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}min`;
}

export default async function StudentHistoryReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getStudentReportData(id);

  if (!report) {
    notFound();
  }

  const { user, gamification, summary, courses, quizHistory, generatedAt } = report;

  const accountStatusLabel =
    user.status === "BLOCKED"
      ? "Conta Bloqueada"
      : user.isExpired
      ? "Plano Expirado"
      : "Ativa";

  const accountStatusBadge =
    user.status === "BLOCKED"
      ? "bg-red-100 text-red-800"
      : user.isExpired
      ? "bg-amber-100 text-amber-800"
      : "bg-emerald-100 text-emerald-800";

  return (
    <div className="min-h-screen bg-zinc-900 print:bg-white">
      <PrintReportToolbar
        backHref={`/admin/users/${user.id}`}
        backLabel="Voltar ao Perfil do Aluno"
        title={`Histórico — ${user.name}`}
      />

      <div className="py-8 px-4 print:p-0">
        <article className="mx-auto max-w-[820px] print:max-w-none bg-white text-slate-900 rounded-2xl print:rounded-none shadow-2xl print:shadow-none overflow-hidden border border-slate-200 print:border-0">
          {/* Top Accent Gradient Bar */}
          <div className="h-2.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-400" />

          <div className="p-8 sm:p-10 print:p-6 space-y-6">
            {/* Executive Letterhead */}
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-slate-200">
              <div className="flex items-center gap-4">
                <img
                  src="/logo.png"
                  alt="niCourse — Online Learning"
                  className="h-11 w-auto object-contain"
                />
                <div className="h-9 w-px bg-slate-200 hidden sm:block" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">
                    Histórico Individual de Desempenho
                  </p>
                  <h1 className="text-xl font-extrabold text-slate-900 leading-tight">
                    {user.name}
                  </h1>
                </div>
              </div>

              <div className="text-left sm:text-right text-[11px] text-slate-500 space-y-0.5">
                <p>
                  <strong className="text-slate-700">Emitido em:</strong>{" "}
                  {generatedAt.toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="text-[10px] text-slate-400">
                  Nível {gamification.level} • {gamification.points} pontos
                </p>
              </div>
            </header>

            {/* Student Identification Box */}
            <section className="avoid-break rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Identificação do Aluno
                </h2>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${accountStatusBadge}`}
                >
                  {accountStatusLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <p>
                  <span className="text-slate-500">Nome completo:</span>{" "}
                  <strong className="text-slate-900">{user.name}</strong>
                </p>
                <p>
                  <span className="text-slate-500">E-mail:</span>{" "}
                  <strong className="text-slate-900">{user.email}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Empresa / Vínculo:</span>{" "}
                  <strong className="text-slate-900">
                    {user.companyName || "Aluno Individual (Sem empresa)"}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Validade do Plano:</span>{" "}
                  <strong className="text-slate-900">
                    {user.planExpiresAt
                      ? user.planExpiresAt.toLocaleDateString("pt-BR")
                      : "Acesso Vitalício"}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Data de Matrícula:</span>{" "}
                  <strong className="text-slate-900">
                    {user.createdAt.toLocaleDateString("pt-BR")}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Último Acesso:</span>{" "}
                  <strong className="text-slate-900">
                    {user.lastWatchedAt
                      ? user.lastWatchedAt.toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Nenhum acesso registrado"}
                  </strong>
                </p>
                {user.lastCourseTitle && (
                  <p className="sm:col-span-2">
                    <span className="text-slate-500">Última aula assistida:</span>{" "}
                    <strong className="text-slate-900">
                      {user.lastCourseTitle} — {user.lastLessonTitle}
                    </strong>
                  </p>
                )}
              </div>
            </section>

            {/* KPI Summary Cards */}
            <section className="avoid-break grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Progresso</p>
                <p className="text-xl font-extrabold text-indigo-600 mt-1">
                  {summary.overallProgress}%
                </p>
                <p className="text-[9px] text-slate-500">
                  {summary.completedLessons}/{summary.totalLessons} aulas
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Carga Estudada</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {formatMinutes(summary.completedMinutes)}
                </p>
                <p className="text-[9px] text-slate-500">
                  de {formatMinutes(summary.totalMinutesAvailable)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Aprovação</p>
                <p className="text-xl font-extrabold text-emerald-600 mt-1">
                  {summary.approvalRate !== null ? `${summary.approvalRate}%` : "—"}
                </p>
                <p className="text-[9px] text-slate-500">
                  {summary.quizzesPassed}/{summary.totalQuizzesTaken} testes
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Média Geral</p>
                <p className="text-xl font-extrabold text-sky-600 mt-1">
                  {summary.averageScore !== null
                    ? summary.averageScore.toFixed(1).replace(".", ",")
                    : "—"}
                </p>
                <p className="text-[9px] text-slate-500">Escala 0 a 10</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Cursos</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {summary.totalCourses}
                </p>
                <p className="text-[9px] text-slate-500">liberados</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Nível / EXP</p>
                <p className="text-xl font-extrabold text-violet-600 mt-1">
                  Nv. {gamification.level}
                </p>
                <p className="text-[9px] text-slate-500">{gamification.points} pts</p>
              </div>
            </section>

            {/* Progress Summary by Course */}
            <section className="space-y-2.5 avoid-break">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Resumo por Curso Liberado ({courses.length})
              </h2>
              {courses.length === 0 ? (
                <p className="text-xs text-slate-500 italic">
                  Nenhum curso liberado para este aluno no momento.
                </p>
              ) : (
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="text-left font-semibold px-3 py-2 rounded-tl-lg">Curso</th>
                      <th className="text-center font-semibold px-2 py-2">Aulas</th>
                      <th className="text-center font-semibold px-2 py-2">Tempo</th>
                      <th className="text-center font-semibold px-2 py-2">Quizzes</th>
                      <th className="text-left font-semibold px-3 py-2 w-40 rounded-tr-lg">
                        Progresso
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((c, idx) => (
                      <tr
                        key={c.id}
                        className={`border-b border-slate-200 ${
                          idx % 2 === 1 ? "bg-slate-50" : "bg-white"
                        }`}
                      >
                        <td className="px-3 py-2 font-semibold text-slate-900">{c.title}</td>
                        <td className="px-2 py-2 text-center text-slate-700 tabular-nums">
                          {c.completedLessons}/{c.lessonsCount}
                        </td>
                        <td className="px-2 py-2 text-center text-slate-600 tabular-nums">
                          {formatMinutes(c.completedMinutes)} / {formatMinutes(c.totalMinutes)}
                        </td>
                        <td className="px-2 py-2 text-center text-slate-700 tabular-nums">
                          {c.quizzesPassed}/{c.quizzesCount}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${c.percentage}%` }}
                              />
                            </div>
                            <span className="font-bold text-slate-800 w-9 text-right tabular-nums">
                              {c.percentage}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            {/* Quiz Attempt History */}
            <section className="space-y-2.5 avoid-break">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Histórico de Avaliações / Quizzes ({quizHistory.length})
              </h2>
              {quizHistory.length === 0 ? (
                <p className="text-xs text-slate-500 italic">
                  Nenhuma avaliação realizada pelo aluno até o momento.
                </p>
              ) : (
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="text-left font-semibold px-3 py-2 rounded-tl-lg">
                        Curso / Aula
                      </th>
                      <th className="text-left font-semibold px-2.5 py-2">Avaliação</th>
                      <th className="text-center font-semibold px-2 py-2">Data</th>
                      <th className="text-center font-semibold px-2 py-2">Nota (Mín.)</th>
                      <th className="text-center font-semibold px-2.5 py-2 rounded-tr-lg">
                        Resultado
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizHistory.map((q, idx) => (
                      <tr
                        key={q.id}
                        className={`border-b border-slate-200 ${
                          idx % 2 === 1 ? "bg-slate-50" : "bg-white"
                        }`}
                      >
                        <td className="px-3 py-2">
                          <p className="font-semibold text-slate-900">{q.courseTitle}</p>
                          <p className="text-[10px] text-slate-500">{q.lessonTitle}</p>
                        </td>
                        <td className="px-2.5 py-2 text-slate-700">{q.quizTitle}</td>
                        <td className="px-2 py-2 text-center text-slate-600 tabular-nums whitespace-nowrap">
                          {q.createdAt.toLocaleDateString("pt-BR")}
                        </td>
                        <td className="px-2 py-2 text-center font-semibold text-slate-900 tabular-nums">
                          {q.score.toFixed(1).replace(".", ",")}{" "}
                          <span className="text-[10px] font-normal text-slate-500">
                            (mín. {q.minScore})
                          </span>
                        </td>
                        <td className="px-2.5 py-2 text-center">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              q.passed
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {q.passed ? "Aprovado" : "Reprovado"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            {/* Detailed Lesson Checklist per Course */}
            {courses.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  3. Detalhamento de Aulas por Curso
                </h2>
                {courses.map((course) => (
                  <div key={course.id} className="avoid-break space-y-1.5">
                    <div className="flex items-center justify-between text-xs bg-slate-100 border border-slate-200 rounded-lg px-3 py-2">
                      <span className="font-bold text-slate-900">{course.title}</span>
                      <span className="text-slate-600 font-semibold">
                        {course.completedLessons}/{course.lessonsCount} aulas ({course.percentage}%)
                      </span>
                    </div>

                    {course.lessons.length === 0 ? (
                      <p className="text-[11px] text-slate-500 italic pl-2">
                        Nenhuma aula cadastrada neste curso.
                      </p>
                    ) : (
                      <table className="w-full border-collapse text-[11px]">
                        <thead>
                          <tr className="border-b border-slate-300 text-slate-600">
                            <th className="text-left font-semibold px-2.5 py-1.5">Módulo</th>
                            <th className="text-left font-semibold px-2.5 py-1.5">Aula</th>
                            <th className="text-center font-semibold px-2 py-1.5">Duração</th>
                            <th className="text-center font-semibold px-2 py-1.5">Quiz</th>
                            <th className="text-center font-semibold px-2.5 py-1.5">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {course.lessons.map((lesson) => (
                            <tr key={lesson.id} className="border-b border-slate-100">
                              <td className="px-2.5 py-1.5 text-slate-500">
                                {lesson.moduleTitle}
                              </td>
                              <td className="px-2.5 py-1.5 font-medium text-slate-800">
                                {lesson.title}
                              </td>
                              <td className="px-2 py-1.5 text-center text-slate-600 tabular-nums">
                                {lesson.duration ? `${lesson.duration} min` : "—"}
                              </td>
                              <td className="px-2 py-1.5 text-center tabular-nums">
                                {lesson.hasQuiz ? (
                                  lesson.quizScore !== null ? (
                                    <span
                                      className={
                                        lesson.quizPassed
                                          ? "text-emerald-700 font-semibold"
                                          : "text-red-700 font-semibold"
                                      }
                                    >
                                      {lesson.quizScore.toFixed(1).replace(".", ",")}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">Pendente</span>
                                  )
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                              <td className="px-2.5 py-1.5 text-center">
                                <span
                                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    lesson.completed
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {lesson.completed ? "Concluída" : "Pendente"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                ))}
              </section>
            )}

            {/* Footer */}
            <footer className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-slate-500">
              <p>
                <strong>niCourse — Online Learning</strong> • Histórico oficial do aluno{" "}
                <strong>{user.name}</strong>
              </p>
              <p>
                Emitido em {generatedAt.toLocaleDateString("pt-BR")} às{" "}
                {generatedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </footer>
          </div>
        </article>
      </div>
    </div>
  );
}
