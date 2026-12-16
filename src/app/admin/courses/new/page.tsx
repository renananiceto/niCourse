"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LoadingModal } from "@/components/ui/loading-modal";

export default function NewCoursePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });

      if (!res.ok) {
        throw new Error("Erro ao criar curso");
      }

      const course = await res.json();
      router.push(`/admin/courses/${course.id}`);
      router.refresh();
    } catch (err) {
      setError("Ocorreu um erro ao criar o curso. Tente novamente.");
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto w-full">
      <LoadingModal
        open={loading}
        status="loading"
        title="Criando novo curso..."
        description="Estamos registrando o curso e preparando o editor de módulos."
        stepText="Salvando no banco de dados"
      />
      <div className="mb-8">
        <Link 
          href="/admin/courses"
          className="inline-flex items-center text-sm text-zinc-400 hover:text-zinc-100 transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Voltar para Cursos
        </Link>
        <h1 className="text-3xl font-bold text-zinc-100">Criar Novo Curso</h1>
        <p className="text-zinc-400 mt-1">Dê um nome e uma descrição para o seu novo curso.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
        <div className="space-y-2">
          <Label htmlFor="title" className="text-zinc-200">Título do Curso</Label>
          <Input 
            id="title" 
            placeholder="Ex: Formação Full Stack" 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-zinc-950 border-zinc-800 text-zinc-100"
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description" className="text-zinc-200">Descrição (Opcional)</Label>
          <Textarea 
            id="description" 
            placeholder="Sobre o que é este curso?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bg-zinc-950 border-zinc-800 text-zinc-100 min-h-[120px]"
            disabled={loading}
          />
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div className="flex justify-end pt-4 border-t border-zinc-800">
          <Button 
            type="submit" 
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
            disabled={loading}
          >
            {loading ? "Criando..." : "Criar Curso e Adicionar Módulos"}
          </Button>
        </div>
      </form>
    </div>
  );
}
