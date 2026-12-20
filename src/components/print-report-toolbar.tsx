"use client";

import Link from "next/link";
import { ArrowLeft, Printer, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintReportToolbar({
  backHref,
  backLabel,
  csvHref,
  title,
}: {
  backHref: string;
  backLabel: string;
  csvHref?: string;
  title: string;
}) {
  return (
    <div className="print:hidden sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur px-4 sm:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href={backHref}
          className="inline-flex items-center text-sm text-zinc-400 hover:text-white transition-colors shrink-0"
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          {backLabel}
        </Link>
        <span className="text-zinc-700 hidden sm:inline">|</span>
        <span className="text-xs sm:text-sm text-zinc-300 truncate hidden sm:inline">
          Pré-visualização: <strong>{title}</strong>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-zinc-400 hidden lg:inline mr-2">
          Dica: escolha <strong>&quot;Salvar como PDF&quot;</strong> e ative{" "}
          <strong>&quot;Gráficos de segundo plano&quot;</strong>.
        </span>
        {csvHref && (
          <a href={csvHref}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
            >
              <Download className="h-4 w-4 mr-1.5" />
              Baixar CSV
            </Button>
          </a>
        )}
        <Button
          type="button"
          size="sm"
          onClick={() => window.print()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Printer className="h-4 w-4 mr-1.5" />
          Salvar PDF / Imprimir
        </Button>
      </div>
    </div>
  );
}
