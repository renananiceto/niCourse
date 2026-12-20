"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoadingModal } from "@/components/ui/loading-modal";

export function CompanyReportActions({
  companyId,
  companyName,
}: {
  companyId: string;
  companyName: string;
}) {
  const [downloadingType, setDownloadingType] = useState<"students" | "courses" | null>(null);

  const handleDownloadCsv = async (type: "students" | "courses") => {
    setDownloadingType(type);
    try {
      const res = await fetch(`/api/admin/companies/${companyId}/report?type=${type}`);
      if (!res.ok) {
        toast.error("Erro ao gerar planilha da empresa.");
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : `relatorio-${type}-${companyName}.csv`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success(
        type === "students"
          ? "Planilha de alunos baixada com sucesso!"
          : "Planilha de cursos baixada com sucesso!"
      );
    } catch (error) {
      console.error(error);
      toast.error("Erro de conexão ao baixar planilha.");
    } finally {
      setDownloadingType(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5 print:hidden">
      <LoadingModal
        open={downloadingType !== null}
        status="loading"
        title="Gerando planilha..."
        description={
          downloadingType === "courses"
            ? `Consolidando desempenho dos cursos da empresa "${companyName}".`
            : `Consolidando progresso, acessos e aprovações dos alunos de "${companyName}".`
        }
        stepText="Preparando arquivo CSV"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => handleDownloadCsv("courses")}
        disabled={downloadingType !== null}
        className="border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200"
      >
        <Download className="h-4 w-4 mr-2" />
        Planilha Cursos (CSV)
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => handleDownloadCsv("students")}
        disabled={downloadingType !== null}
        className="border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200"
      >
        <Download className="h-4 w-4 mr-2" />
        Planilha Alunos (CSV)
      </Button>
      <Link href={`/admin/companies/${companyId}/report`}>
        <Button type="button" className="bg-indigo-600 hover:bg-indigo-700 text-white">
          <FileText className="h-4 w-4 mr-2" />
          Gerar Relatório PDF
        </Button>
      </Link>
    </div>
  );
}
