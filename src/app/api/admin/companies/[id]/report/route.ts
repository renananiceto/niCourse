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
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "empresa"
  );
}

function formatDecimalPtBr(value: number | null): string {
  if (value === null) return "";
  return value.toFixed(1).replace(".", ",");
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
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") === "courses" ? "courses" : "students";

    const report = await getCompanyReportData(id);

    if (!report) {
      return new NextResponse("Empresa não encontrada", { status: 404 });
    }

    const sep = ";";
    const lines: string[] = [];
    const nowMs = report.generatedAt.getTime();
    const dateStamp = report.generatedAt.toISOString().slice(0, 10);

    if (type === "courses") {
      // Single clean table: 1 row per course (easy to sort/filter in Excel)
      lines.push(
        [
          "Empresa",
          "Curso",
          "Módulos",
          "Aulas",
          "Quizzes",
          "Total de Alunos da Empresa",
          "Alunos que Iniciaram",
          "Alunos que Concluíram",
          "Progresso Médio (%)",
          "Tentativas de Quiz",
          "Aprovações em Quiz",
          "Taxa de Aprovação (%)",
          "Média das Notas (0 a 10)",
        ]
          .map(csvCell)
          .join(sep)
      );

      for (const c of report.courses) {
        lines.push(
          [
            report.company.name,
            c.title,
            c.modulesCount,
            c.lessonsCount,
            c.quizzesCount,
            report.summary.totalStudents,
            c.studentsStarted,
            c.studentsCompleted,
            c.avgProgressPercentage,
            c.quizAttemptsCount,
            c.quizPassedCount,
            c.quizApprovalRate !== null ? c.quizApprovalRate : "",
            formatDecimalPtBr(c.quizAverageScore),
          ]
            .map(csvCell)
            .join(sep)
        );
      }

      const csvContent = "\uFEFF" + lines.join("\r\n");
      const filename = `cursos-${slugify(report.company.name)}-${dateStamp}.csv`;

      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    // Default: Single clean table — 1 row per student, consistent columns throughout
    lines.push(
      [
        "Empresa",
        "Aluno",
        "E-mail",
        "Status da Conta",
        "Situação do Plano",
        "Data de Expiração",
        "Situação nos Estudos",
        "Aulas Concluídas",
        "Total de Aulas",
        "Aulas Pendentes",
        "Progresso (%)",
        "Último Curso Acessado",
        "Última Aula Acessada",
        "Data do Último Acesso",
        "Dias sem Acesso",
        "Quizzes Realizados",
        "Quizzes Aprovados",
        "Quizzes Reprovados",
        "Taxa de Aprovação (%)",
        "Média das Notas (0 a 10)",
        "Progresso por Curso",
      ]
        .map(csvCell)
        .join(sep)
    );

    for (const s of report.students) {
      const accountStatus = s.status === "BLOCKED" ? "Bloqueada" : "Ativa";
      const planStatus = !s.planExpiresAt
        ? "Vitalício"
        : s.isExpired
        ? "Expirado"
        : "Válido";
      const planExpirationDate = s.planExpiresAt
        ? s.planExpiresAt.toLocaleDateString("pt-BR")
        : "Vitalício";

      const studyStatus =
        s.totalLessons > 0 && s.completedLessons >= s.totalLessons
          ? "Concluído"
          : s.completedLessons > 0 || s.lastWatchedAt
          ? "Em andamento"
          : "Não iniciou";

      const pendingLessons = Math.max(0, s.totalLessons - s.completedLessons);

      const lastAccessDate = s.lastWatchedAt
        ? s.lastWatchedAt.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "";

      const daysSinceAccess = s.lastWatchedAt
        ? Math.max(0, Math.floor((nowMs - s.lastWatchedAt.getTime()) / (1000 * 60 * 60 * 24)))
        : "";

      const failedQuizzes = Math.max(0, s.totalQuizzesTaken - s.quizzesPassed);

      const coursesSummaryText = s.coursesBreakdown
        .map((cb) => `${cb.courseTitle}: ${cb.completedLessons}/${cb.totalLessons} (${cb.percentage}%)`)
        .join(" | ");

      lines.push(
        [
          report.company.name,
          s.name,
          s.email,
          accountStatus,
          planStatus,
          planExpirationDate,
          studyStatus,
          s.completedLessons,
          s.totalLessons,
          pendingLessons,
          s.overallProgress,
          s.lastCourseTitle || "",
          s.lastLessonTitle || "",
          lastAccessDate,
          daysSinceAccess,
          s.totalQuizzesTaken,
          s.quizzesPassed,
          failedQuizzes,
          s.approvalRate !== null ? s.approvalRate : "",
          formatDecimalPtBr(s.averageScore),
          coursesSummaryText,
        ]
          .map(csvCell)
          .join(sep)
      );
    }

    // Prepend UTF-8 BOM so Microsoft Excel opens Portuguese characters correctly
    const csvContent = "\uFEFF" + lines.join("\r\n");
    const filename = `relatorio-alunos-${slugify(report.company.name)}-${dateStamp}.csv`;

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
