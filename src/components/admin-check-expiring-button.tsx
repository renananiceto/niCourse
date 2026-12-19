"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MailWarning } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoadingModal } from "@/components/ui/loading-modal";

export function AdminCheckExpiringButton() {
  const router = useRouter();
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/cron/expiring-plans", {
        method: "POST",
      });

      if (!res.ok) {
        toast.error("Erro ao verificar planos prestes a expirar.");
        return;
      }

      const data = await res.json();
      if (data.checked === 0) {
        toast.info("Nenhum aluno novo com plano a expirar nos próximos 5 dias.");
      } else if (data.sent > 0) {
        toast.success(
          `${data.sent} e-mail(s) de aviso enviado(s)${
            data.failed > 0 ? ` (${data.failed} falha(s))` : ""
          }.`
        );
      } else {
        toast.warning(
          `${data.checked} aluno(s) encontrado(s), mas nenhum e-mail foi enviado (${data.failed} falha(s)).`
        );
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Erro de conexão ao verificar expirações.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <LoadingModal
        open={checking}
        status="loading"
        title="Verificando expirações..."
        description="Conferindo alunos com plano vencendo em até 5 dias e enviando avisos pendentes por e-mail."
        stepText="Checando planos"
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCheck}
        disabled={checking}
        className="border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 hover:text-amber-200"
      >
        <MailWarning className="h-4 w-4 mr-1.5" />
        Avisar Vencimentos
      </Button>
    </>
  );
}
