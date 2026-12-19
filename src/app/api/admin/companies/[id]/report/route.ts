import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getCompanyReportData } from "@/lib/company-report";

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  // Mitigate spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "empresa";
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { id } = await params;
    const report = await getCompanyReportData(id);

    if (!report) {
      return new NextResponse("Empresa não encontrada", { status: 404 });
    }

    const lines: string[] = [];
    const sep = ";";

    // Executive Summary section
    lines.push([csvCell("RELATÓRIO DA EMPRESA"), csvCell(report.company.name)].join(sep));
    lines.push([csvCell("Gerado em"), csvCell(report.generatedAt.toLocaleString("pt-BR"))].join(sep));
    lines.push([csvCell("Total de Alunos"), csvCell(report.summary.totalStudents)].join(sep));
    lines.push([csvCell("Alunos Ativos"), csvCell(report.summary.activeStudents)].join(sep));
    lines.push([csvCell("Alunos Bloqueados"), csvCell(report.summary.blockedStudents)].join(sep));
    lines.push([csvCell("Planos Expirados"), csvCell(report.summary.expiredStudents)].join(sep));
    lines.push([csvCell("Ativos nos últimos 7 dias"), csvCell(report.summary.studentsActiveLast7Days)].join(sep));
    lines.push([csvCell("Alunos que ainda não iniciaram"), csvCell(report.summary.studentsNotStarted)].join(sep));
    lines.push([csvCell("Cursos Liberados"), csvCell(report.summary.totalCourses)].join(sep));
    lines.push([csvCell("Progresso Médio Geral (%)"), csvCell(`${report.summary.avgProgressPercentage}%`)].join(sep));
    lines.push([
      csvCell("Taxa de Aprovação Geral (%)"),
      csvCell(
        report.summary.overallApprovalRate !== null
          ? `${report.summary.overallApprovalRate}%`
          : "Sem tentativas"
      ),
    ].join(sep));
    lines.push([
      csvCell("Média Geral nos Testes"),
      csvCell(
        report.summary.overallAverageScore !== null
          ? report.summary.overallAverageScore.toFixed(1).replace(".", ",")
          : "Sem tentativas"
      ),
    ].join(sep));
    lines.push("");

    // Course Breakdown section
    lines.push(csvCell("DESEMPENHO POR CURSO"));
    lines.push(
      [
        "Curso",
        "Módulos",
        "Aulas",
        "Quizzes",
        "Alunos Iniciaram",
        "Alunos Concluíram",
        "Progresso Médio (%)",
        "Taxa de Aprovação (%)",
        "Média dos Testes",
      ]
        .map(csvCell)
        .join(sep)
    );
    for (const c of report.courses) {
      lines.push(
        [
          c.title,
          c.modulesCount,
          c.lessonsCount,
          c.quizzesCount,
          c.studentsStarted,
          c.studentsCompleted,
          `${c.avgProgressPercentage}%`,
          c.quizApprovalRate !== null ? `${c.quizApprovalRate}%` : "-",
          c.quizAverageScore !== null ? c.quizAverageScore.toFixed(1).replace(".", ",") : "-",
        ]
          .map(csvCell)
          .join(sep)
      );
    }
    lines.push("");

    // Students Detailed Table section
    lines.push(csvCell("RESUMO POR ALUNO"));
    lines.push(
      [
        "Nome",
        "E-mail",
        "Status",
        "Validade do Plano",
        "Aulas Concluídas",
        "Total de Aulas",
        "Progresso (%)",
        "Último Curso Acessado",
        "Última Aula Acessada",
        "Data da Última Visualização",
        "Quizzes Realizados",
        "Quizzes Aprovados",
        "Taxa de Aprovação (%)",
        "Média das Notas",
      ]
        .map(csvCell)
        .join(sep)
    );

    for (const s of report.students) {
      const statusLabel =
        s.status === "BLOCKED"
          ? "Bloqueado"
          : s.isExpired
          ? "Plano Expirado"
          : "Ativo";
      const planLabel = s.planExpiresAt
        ? s.planExpiresAt.toLocaleDateString("pt-BR")
        : "Vitalício";
      const lastViewLabel = s.lastWatchedAt
        ? s.lastWatchedAt.toLocaleString("pt-BR")
        : "Nunca acessou";

      lines.push(
        [
          s.name,
          s.email,
          statusLabel,
          planLabel,
          s.completedLessons,
          s.totalLessons,
          `${s.overallProgress}%`,
          s.lastCourseTitle || "-",
          s.lastLessonTitle || "-",
          lastViewLabel,
          s.totalQuizzesTaken,
          s.quizzesPassed,
          s.approvalRate !== null ? `${s.approvalRate}%` : "-",
          s.averageScore !== null ? s.averageScore.toFixed(1).replace(".", ",") : "-",
        ]
          .map(csvCell)
          .join(sep)
      );
    }

    // Prepend UTF-8 BOM so Microsoft Excel opens Portuguese characters correctly
    const csvContent = "\uFEFF" + lines.join("\r\n");
    const dateStamp = report.generatedAt.toISOString().slice(0, 10);
    const filename = `relatorio-${slugify(report.company.name)}-${dateStamp}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[ADMIN_COMPANY_REPORT_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
