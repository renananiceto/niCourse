"use client";

import { useState } from "react";
import { Download, Printer } from "lucide-react";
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
  const [downloading, setDownloading] = useState(false);

  const handleDownloadCsv = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`/api/admin/companies/${companyId}/report`);
      if (!res.ok) {
        toast.error("Erro ao gerar relatório da empresa.");
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : `relatorio-${companyName}.csv`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success("Relatório baixado com sucesso! (compatível com Excel)");
    } catch (error) {
      console.error(error);
      toast.error("Erro de conexão ao baixar relatório.");
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5 print:hidden">
      <LoadingModal
        open={downloading}
        status="loading"
        title="Gerando relatório..."
        description={`Consolidando dados de progresso, quizzes e acessos da empresa "${companyName}".`}
        stepText="Preparando arquivo"
      />
      <Button
        type="button"
        variant="outline"
        onClick={handlePrintPdf}
        className="border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200"
      >
        <Printer className="h-4 w-4 mr-2" />
        Salvar PDF / Imprimir
      </Button>
      <Button
        type="button"
        onClick={handleDownloadCsv}
        disabled={downloading}
        className="bg-indigo-600 hover:bg-indigo-700 text-white"
      >
        <Download className="h-4 w-4 mr-2" />
        Baixar Relatório (Excel / CSV)
      </Button>
    </div>
  );
}
