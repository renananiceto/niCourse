import { notFound } from "next/navigation";
import { getCompanyReportData } from "@/lib/company-report";
import { PrintReportToolbar } from "@/components/print-report-toolbar";

export const dynamic = "force-dynamic";

export default async function CompanyExecutiveReportPage({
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

  // Build crisp executive observations
  const observations: string[] = [];
  if (summary.totalStudents === 0) {
    observations.push("Ainda não há alunos vinculados a esta empresa.");
  } else {
    const completedAllCount = students.filter(
      (s) => s.totalLessons > 0 && s.completedLessons >= s.totalLessons
    ).length;
    observations.push(
      `${summary.studentsStarted} de ${summary.totalStudents} aluno(s) (${Math.round(
        (summary.studentsStarted / summary.totalStudents) * 100
      )}%) já iniciaram os estudos e ${completedAllCount} concluíram 100% da trilha liberada.`
    );
    if (summary.studentsNotStarted > 0) {
      observations.push(
        `${summary.studentsNotStarted} aluno(s) ainda não realizaram nenhum acesso ou conclusão de aula.`
      );
    }
    if (summary.expiredStudents > 0) {
      observations.push(
        `${summary.expiredStudents} aluno(s) estão com o plano expirado e precisam de renovação.`
      );
    }
    if (summary.overallApprovalRate !== null) {
      observations.push(
        `A taxa geral de aprovação em exercícios é de ${summary.overallApprovalRate}% (${summary.totalQuizzesPassed}/${summary.totalQuizAttempts} aprovados), com média ${summary.overallAverageScore?.toFixed(1).replace(".", ",")}/10.`
      );
    }
  }

  return (
    <div className="min-h-screen bg-zinc-900 print:bg-white">
      <PrintReportToolbar
        backHref={`/admin/companies/${company.id}`}
        backLabel="Voltar ao Perfil da Empresa"
        csvHref={`/api/admin/companies/${company.id}/report`}
        title={`Relatório — ${company.name}`}
      />

      <div className="py-8 px-4 print:p-0 print-landscape">
        <article className="mx-auto max-w-[1120px] print:max-w-none bg-white text-slate-900 rounded-2xl print:rounded-none shadow-2xl print:shadow-none overflow-hidden border border-slate-200 print:border-0">
          {/* Top Accent Gradient Bar */}
          <div className="h-2.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-400" />

          <div className="p-8 sm:p-10 print:p-6 space-y-7">
            {/* Executive Letterhead */}
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b-2 border-slate-200">
              <div className="flex items-center gap-5">
                <img
                  src="/logo.png"
                  alt="niCourse — Online Learning"
                  className="h-12 w-auto object-contain"
                />
                <div className="h-10 w-px bg-slate-200 hidden sm:block" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">
                    Relatório Executivo Corporativo
                  </p>
                  <h1 className="text-2xl font-extrabold text-slate-900 leading-tight">
                    {company.name}
                  </h1>
                </div>
              </div>

              <div className="text-left sm:text-right text-xs text-slate-500 space-y-0.5">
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
                <p>
                  <strong className="text-slate-700">Empresa desde:</strong>{" "}
                  {company.createdAt.toLocaleDateString("pt-BR")}
                </p>
                <p className="text-[11px] text-slate-400">Documento confidencial</p>
              </div>
            </header>

            {/* KPI Summary Grid */}
            <section className="avoid-break">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Indicadores Gerais
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Total de Alunos
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {summary.totalStudents}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {summary.activeStudents} ativo(s) • {summary.blockedStudents} bloq.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Taxa de Aprovação
                  </p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                    {summary.overallApprovalRate !== null
                      ? `${summary.overallApprovalRate}%`
                      : "—"}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {summary.totalQuizAttempts > 0
                      ? `${summary.totalQuizzesPassed}/${summary.totalQuizAttempts} aprovados`
                      : "Sem avaliações"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Média dos Testes
                  </p>
                  <p className="text-2xl font-extrabold text-indigo-600 mt-1">
                    {summary.overallAverageScore !== null
                      ? summary.overallAverageScore.toFixed(1).replace(".", ",")
                      : "—"}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Escala de 0 a 10</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Progresso Médio
                  </p>
                  <p className="text-2xl font-extrabold text-sky-600 mt-1">
                    {summary.avgProgressPercentage}%
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {summary.totalLessonCompletions} aulas concluídas
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Ativos (7 dias)
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {summary.studentsActiveLast7Days}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {summary.totalStudents > 0
                      ? `${Math.round(
                          (summary.studentsActiveLast7Days / summary.totalStudents) * 100
                        )}% engajamento`
                      : "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Não Iniciaram
                  </p>
                  <p
                    className={`text-2xl font-extrabold mt-1 ${
                      summary.studentsNotStarted > 0 ? "text-amber-600" : "text-slate-900"
                    }`}
                  >
                    {summary.studentsNotStarted}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {summary.totalCourses} curso(s) liberado(s)
                  </p>
                </div>
              </div>
            </section>

            {/* Executive Insights */}
            <section className="avoid-break rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-2">
                Resumo Executivo
              </h2>
              <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                {observations.map((obs, idx) => (
                  <li key={idx}>{obs}</li>
                ))}
              </ul>
            </section>

            {/* Course Breakdown Table */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Desempenho por Curso Liberado ({courses.length})
              </h2>
              {courses.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-3">
                  Nenhum curso liberado para esta empresa.
                </p>
              ) : (
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="text-left font-semibold px-3 py-2.5 rounded-tl-lg">
                        Curso
                      </th>
                      <th className="text-center font-semibold px-2.5 py-2.5">Módulos</th>
                      <th className="text-center font-semibold px-2.5 py-2.5">Aulas</th>
                      <th className="text-center font-semibold px-2.5 py-2.5">Iniciaram</th>
                      <th className="text-center font-semibold px-2.5 py-2.5">Concluíram</th>
                      <th className="text-left font-semibold px-3 py-2.5 w-44">
                        Progresso Médio
                      </th>
                      <th className="text-center font-semibold px-2.5 py-2.5">Aprovação</th>
                      <th className="text-center font-semibold px-2.5 py-2.5 rounded-tr-lg">
                        Média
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
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{c.title}</td>
                        <td className="px-2.5 py-2.5 text-center text-slate-600">
                          {c.modulesCount}
                        </td>
                        <td className="px-2.5 py-2.5 text-center text-slate-600">
                          {c.lessonsCount}
                        </td>
                        <td className="px-2.5 py-2.5 text-center text-slate-700">
                          {c.studentsStarted}/{summary.totalStudents}
                        </td>
                        <td className="px-2.5 py-2.5 text-center text-slate-700">
                          {c.studentsCompleted}/{summary.totalStudents}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-indigo-600 rounded-full"
                                style={{ width: `${c.avgProgressPercentage}%` }}
                              />
                            </div>
                            <span className="font-bold text-slate-800 w-9 text-right tabular-nums">
                              {c.avgProgressPercentage}%
                            </span>
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5 text-center">
                          {c.quizApprovalRate !== null ? (
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                c.quizApprovalRate >= 70
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {c.quizApprovalRate}%
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2.5 text-center font-semibold text-slate-800 tabular-nums">
                          {c.quizAverageScore !== null
                            ? c.quizAverageScore.toFixed(1).replace(".", ",")
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            {/* Students Detailed Table */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Detalhamento Individual dos Alunos ({students.length})
              </h2>
              {students.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-3">
                  Nenhum aluno vinculado a esta empresa.
                </p>
              ) : (
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="text-left font-semibold px-2.5 py-2.5 rounded-tl-lg">
                        Aluno / E-mail
                      </th>
                      <th className="text-center font-semibold px-2 py-2.5">Conta / Plano</th>
                      <th className="text-left font-semibold px-2.5 py-2.5 w-36">
                        Progresso
                      </th>
                      <th className="text-left font-semibold px-2.5 py-2.5">
                        Último Curso / Aula
                      </th>
                      <th className="text-center font-semibold px-2 py-2.5">Último Acesso</th>
                      <th className="text-center font-semibold px-2 py-2.5">Testes</th>
                      <th className="text-center font-semibold px-2 py-2.5 rounded-tr-lg">
                        Aprovação
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s, idx) => {
                      const statusText =
                        s.status === "BLOCKED"
                          ? "Bloqueado"
                          : s.isExpired
                          ? "Expirado"
                          : "Ativo";
                      const statusColor =
                        s.status === "BLOCKED"
                          ? "bg-red-100 text-red-800"
                          : s.isExpired
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800";

                      return (
                        <tr
                          key={s.id}
                          className={`border-b border-slate-200 align-middle ${
                            idx % 2 === 1 ? "bg-slate-50" : "bg-white"
                          }`}
                        >
                          <td className="px-2.5 py-2">
                            <p className="font-semibold text-slate-900">{s.name}</p>
                            <p className="text-[10px] text-slate-500">{s.email}</p>
                          </td>
                          <td className="px-2 py-2 text-center">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${statusColor}`}
                            >
                              {statusText}
                            </span>
                            <p className="text-[9px] text-slate-500 mt-0.5">
                              {s.planExpiresAt
                                ? `até ${s.planExpiresAt.toLocaleDateString("pt-BR")}`
                                : "Vitalício"}
                            </p>
                          </td>
                          <td className="px-2.5 py-2">
                            <div className="flex items-center justify-between text-[10px] mb-1">
                              <span className="text-slate-500 tabular-nums">
                                {s.completedLessons}/{s.totalLessons} aulas
                              </span>
                              <span className="font-bold text-slate-800 tabular-nums">
                                {s.overallProgress}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${s.overallProgress}%` }}
                              />
                            </div>
                          </td>
                          <td className="px-2.5 py-2">
                            {s.lastCourseTitle ? (
                              <>
                                <p className="font-semibold text-slate-800 leading-tight">
                                  {s.lastCourseTitle}
                                </p>
                                <p className="text-[10px] text-slate-500 leading-tight">
                                  {s.lastLessonTitle}
                                </p>
                              </>
                            ) : (
                              <span className="text-slate-400 italic">Ainda não acessou</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-center whitespace-nowrap text-slate-700 tabular-nums">
                            {s.lastWatchedAt ? (
                              <>
                                <p className="font-medium">
                                  {s.lastWatchedAt.toLocaleDateString("pt-BR")}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {s.lastWatchedAt.toLocaleTimeString("pt-BR", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </p>
                              </>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-center text-slate-700 tabular-nums">
                            {s.totalQuizzesTaken > 0 ? (
                              <>
                                <p className="font-semibold">
                                  {s.quizzesPassed}/{s.totalQuizzesTaken}
                                </p>
                                <p className="text-[9px] text-slate-500">
                                  Média {s.averageScore?.toFixed(1).replace(".", ",")}
                                </p>
                              </>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-center">
                            {s.approvalRate !== null ? (
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  s.approvalRate >= 70
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-red-100 text-red-800"
                                }`}
                              >
                                {s.approvalRate}%
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </section>

            {/* Footer */}
            <footer className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-slate-500">
              <p>
                <strong>niCourse — Online Learning</strong> • Relatório confidencial gerado para{" "}
                <strong>{company.name}</strong>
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
