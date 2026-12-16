"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Plus, Trash2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { LoadingModal } from "@/components/ui/loading-modal";

type Option = {
  text: string;
  isCorrect: boolean;
};

type Question = {
  text: string;
  options: Option[];
};

export default function ExerciseBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const lessonId = resolvedParams.id;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [title, setTitle] = useState("Exercícios de Fixação");
  const [minScore, setMinScore] = useState<number>(7.0);
  const [questions, setQuestions] = useState<Question[]>([]);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const res = await fetch(`/api/lessons/${lessonId}/exercises`);
        if (res.ok) {
          const data = await res.json();
          if (data) {
            setTitle(data.title);
            setMinScore(data.minScore);
            // map db data back to our state format
            setQuestions(data.questions.map((q: any) => ({
              text: q.text,
              options: q.options.map((o: any) => ({
                text: o.text,
                isCorrect: o.isCorrect
              }))
            })));
          } else {
            // default state for new quiz
            setQuestions([
              {
                text: "",
                options: [
                  { text: "", isCorrect: true },
                  { text: "", isCorrect: false }
                ]
              }
            ]);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [lessonId]);

  const addQuestion = () => {
    setQuestions([
      ...questions, 
      { 
        text: "", 
        options: [
          { text: "", isCorrect: true },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false }
        ] 
      }
    ]);
  };

  const updateQuestionText = (qIndex: number, text: string) => {
    const newQ = [...questions];
    newQ[qIndex].text = text;
    setQuestions(newQ);
  };

  const removeQuestion = (qIndex: number) => {
    setQuestions(questions.filter((_, i) => i !== qIndex));
  };

  const addOption = (qIndex: number) => {
    const newQ = [...questions];
    newQ[qIndex].options.push({ text: "", isCorrect: false });
    setQuestions(newQ);
  };

  const removeOption = (qIndex: number, oIndex: number) => {
    const newQ = [...questions];
    newQ[qIndex].options = newQ[qIndex].options.filter((_, i) => i !== oIndex);
    // Ensure at least one option remains correct if we deleted the correct one
    if (newQ[qIndex].options.length > 0 && !newQ[qIndex].options.some(o => o.isCorrect)) {
      newQ[qIndex].options[0].isCorrect = true;
    }
    setQuestions(newQ);
  };

  const updateOptionText = (qIndex: number, oIndex: number, text: string) => {
    const newQ = [...questions];
    newQ[qIndex].options[oIndex].text = text;
    setQuestions(newQ);
  };

  const setCorrectOption = (qIndex: number, oIndex: number) => {
    const newQ = [...questions];
    // make all false first
    newQ[qIndex].options.forEach(o => o.isCorrect = false);
    // set selected as true
    newQ[qIndex].options[oIndex].isCorrect = true;
    setQuestions(newQ);
  };

  const handleSave = async () => {
    // Validation
    if (!title) {
      setError("O título do exercício é obrigatório.");
      return;
    }
    if (questions.length === 0) {
      setError("Adicione pelo menos uma questão.");
      return;
    }
    for (const q of questions) {
      if (!q.text) {
        setError("Todas as questões devem ter um texto.");
        return;
      }
      if (q.options.length < 2) {
        setError("Cada questão deve ter pelo menos 2 alternativas.");
        return;
      }
      for (const o of q.options) {
        if (!o.text) {
          setError("Todas as alternativas devem ter texto preenchido.");
          return;
        }
      }
      if (!q.options.some(o => o.isCorrect)) {
        setError("Cada questão deve ter exatamente 1 resposta correta marcada.");
        return;
      }
    }

    setSaving(true);
    setError("");
    setSuccess(false);

    try {
      const res = await fetch(`/api/lessons/${lessonId}/exercises`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          minScore: Number(minScore),
          questions
        })
      });

      if (!res.ok) throw new Error("Erro ao salvar exercícios");
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-white">Carregando construtor...</div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto w-full">
      <LoadingModal
        open={saving}
        status="loading"
        title="Salvando exercícios..."
        description="Estamos registrando todas as questões e alternativas da aula."
        stepText="Gravando questionário"
      />
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link 
            href="#"
            onClick={(e) => {
              e.preventDefault();
              router.back();
            }}
            className="inline-flex items-center text-sm text-zinc-400 hover:text-zinc-100 transition-colors mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Voltar para o Módulo
          </Link>
          <h1 className="text-3xl font-bold text-zinc-100">Construtor de Exercícios</h1>
          <p className="text-zinc-400">Monte as perguntas que os alunos deverão responder após assistir ao vídeo.</p>
        </div>
        
        <Button 
          onClick={handleSave} 
          disabled={saving}
          className="bg-indigo-600 hover:bg-indigo-700"
        >
          {saving ? "Salvando..." : (
            <><Save className="h-4 w-4 mr-2" /> Salvar Tudo</>
          )}
        </Button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 p-4 rounded-md mb-6 flex items-center">
          <CheckCircle className="h-5 w-5 mr-2" />
          Exercícios salvos com sucesso!
        </div>
      )}

      <div className="space-y-6">
        {/* Configurações Gerais do Quiz */}
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-lg">Configurações Gerais</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-zinc-300">Título do Teste</Label>
              <Input 
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="bg-zinc-950 border-zinc-800 text-white"
                placeholder="Ex: Exercícios de Fixação"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-zinc-300">Nota de Corte (0 a 10)</Label>
              <Input 
                type="number"
                min="0" max="10" step="0.5"
                value={minScore}
                onChange={e => setMinScore(parseFloat(e.target.value))}
                className="bg-zinc-950 border-zinc-800 text-white"
              />
            </div>
          </CardContent>
        </Card>

        {/* Lista de Questões */}
        <div className="space-y-8">
          {questions.map((q, qIndex) => (
            <Card key={qIndex} className="bg-zinc-900 border-zinc-700 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
                <div className="flex-1 mr-4">
                  <Label className="text-zinc-300 text-xs uppercase tracking-wider mb-2 block">
                    Questão {qIndex + 1}
                  </Label>
                  <Input 
                    value={q.text}
                    onChange={e => updateQuestionText(qIndex, e.target.value)}
                    className="bg-zinc-950 border-zinc-700 text-white text-lg py-6"
                    placeholder="Digite a pergunta aqui..."
                  />
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => removeQuestion(qIndex)}
                  className="text-zinc-500 hover:text-red-400 hover:bg-red-400/10 mt-6"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <Label className="text-zinc-400 text-sm">Alternativas</Label>
                
                {q.options.map((opt, oIndex) => (
                  <div key={oIndex} className="flex items-center gap-3 bg-zinc-950/50 p-2 rounded-md border border-zinc-800 focus-within:border-indigo-500/50 transition-colors">
                    <div className="flex items-center justify-center pt-1">
                      <Checkbox 
                        checked={opt.isCorrect}
                        onCheckedChange={() => setCorrectOption(qIndex, oIndex)}
                        className="rounded-full h-5 w-5 border-zinc-600 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                      />
                    </div>
                    <Input 
                      value={opt.text}
                      onChange={e => updateOptionText(qIndex, oIndex, e.target.value)}
                      className="flex-1 bg-transparent border-none text-zinc-200 focus-visible:ring-0 px-1"
                      placeholder={`Alternativa ${String.fromCharCode(65 + oIndex)}`}
                    />
                    {q.options.length > 2 && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => removeOption(qIndex, oIndex)}
                        className="h-8 w-8 text-zinc-600 hover:text-red-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
                
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => addOption(qIndex)}
                  className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-400/10 mt-2"
                >
                  <Plus className="h-3 w-3 mr-1" /> Adicionar Alternativa
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button 
          onClick={addQuestion}
          variant="outline" 
          className="w-full py-8 border-dashed border-2 border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800/50"
        >
          <Plus className="h-5 w-5 mr-2" /> Adicionar Nova Questão
        </Button>
      </div>
    </div>
  );
}
