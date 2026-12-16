"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoadingModal } from "@/components/ui/loading-modal";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";

export function DeleteCourseButton({ courseId, courseTitle }: { courseId: string; courseTitle: string }) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [open, setOpen] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Curso excluído com sucesso.");
        setOpen(false);
        router.refresh();
      } else {
        toast.error("Erro ao excluir curso.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro de conexão ao excluir curso.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
    <LoadingModal
      open={isDeleting}
      status="loading"
      title="Excluindo curso..."
      description={`Removendo "${courseTitle}" e todos os seus módulos e aulas.`}
      stepText="Atualizando banco de dados"
    />
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger 
        render={
          <Button 
            variant="destructive" 
            size="icon"
            title="Excluir Curso"
            className="bg-red-900/20 text-red-500 hover:bg-red-900/40 hover:text-red-400 border border-red-900/30"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        }
      />
      <DialogContent className="sm:max-w-[425px] bg-zinc-950 border-zinc-800 text-zinc-100">
        <DialogHeader>
          <DialogTitle>Confirmar Exclusão</DialogTitle>
          <DialogDescription className="text-zinc-400">
            Tem certeza que deseja excluir o curso <strong>&quot;{courseTitle}&quot;</strong>? Esta ação excluirá todos os módulos, aulas, testes e o histórico dos alunos neste curso de forma irreversível.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-4 gap-2 sm:gap-0">
          <DialogClose 
            render={
              <Button variant="outline" className="border-zinc-700 hover:bg-zinc-800 text-zinc-300">
                Cancelar
              </Button>
            }
          />
          <Button 
            variant="destructive" 
            onClick={handleDelete} 
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {isDeleting ? "Excluindo..." : "Sim, excluir curso"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}
