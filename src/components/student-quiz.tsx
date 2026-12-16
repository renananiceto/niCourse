"use client";

import { useState } from "react";
import { CheckCircle, XCircle, RefreshCcw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { LoadingModal } from "@/components/ui/loading-modal";

type StudentQuizProps = {
  quiz: any;
  previousAttempt?: any;
  onAttemptSaved: (attempt: any) => void;
};

export function StudentQuiz({ quiz, previousAttempt, onAttemptSaved }: StudentQuizProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // If the user wants to retry after failing
  const [retryMode, setRetryMode] = useState(false);

  const handleSubmit = async () => {
    const unanswered = quiz.questions.filter((q: any) => !answers[q.id]);
    if (unanswered.length > 0) {
      setError("Por favor, responda todas as questões antes de enviar.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/student/quiz/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers })
      });

      if (!res.ok) {
        throw new Error("Erro ao corrigir a prova.");
      }

      const attemptResult = await res.json();
      
      // We pass it up to update the global state so it persists
      onAttemptSaved(attemptResult);
      setRetryMode(false);
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const attemptToDisplay = retryMode ? null : previousAttempt;

  if (attemptToDisplay) {
    return (
      <Card className={`mt-8 border-2 ${attemptToDisplay.passed ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-red-500/50 bg-red-500/5'}`}>
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex items-center justify-center h-16 w-16 rounded-full bg-zinc-950">
            {attemptToDisplay.passed ? (
              <CheckCircle className="h-8 w-8 text-emerald-500" />
            ) : (
              <XCircle className="h-8 w-8 text-red-500" />
            )}
          </div>
          <CardTitle className="text-2xl">
            {attemptToDisplay.passed ? "Você foi aprovado!" : "Você não atingiu a nota mínima."}
          </CardTitle>
          <CardDescription className="text-zinc-300">
            Sua nota foi <strong className="text-white text-lg">{attemptToDisplay.score.toFixed(1)}</strong> 
            (Mínimo para passar: {quiz.minScore})
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center pt-2">
          {!attemptToDisplay.passed ? (
            <Button 
              onClick={() => {
                setRetryMode(true);
                setAnswers({});
              }}
              variant="outline" 
              className="border-red-500/50 text-red-400 hover:bg-red-500/10"
            >
              <RefreshCcw className="h-4 w-4 mr-2" />
              Tentar Novamente
            </Button>
          ) : (
            <p className="text-sm text-emerald-400">Excelente trabalho! Você compreendeu o conteúdo deste vídeo.</p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mt-8">
      <LoadingModal
        open={loading}
        status="loading"
        title="Corrigindo suas respostas..."
        description="Estamos avaliando o exercício e registrando sua pontuação."
        stepText="Calculando nota"
      />
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-white mb-2">{quiz.title}</h3>
        <p className="text-zinc-400">Responda aos exercícios abaixo para validar seu aprendizado. (Nota mínima: {quiz.minScore})</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      <div className="space-y-8">
        {quiz.questions.map((q: any, i: number) => (
          <Card key={q.id} className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-lg leading-relaxed text-zinc-200">
                <span className="text-indigo-400 mr-2">{i + 1}.</span> {q.text}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup 
                value={answers[q.id] || ""} 
                onValueChange={(val) => setAnswers(prev => ({ ...prev, [q.id]: val }))}
                className="space-y-3"
              >
                {q.options.map((opt: any, index: number) => (
                  <div key={opt.id} className="flex items-start space-x-3 bg-zinc-950 p-4 rounded-lg border border-zinc-800 hover:border-zinc-700 transition-colors">
                    <RadioGroupItem value={opt.id} id={opt.id} className="mt-1" />
                    <Label htmlFor={opt.id} className="flex-1 cursor-pointer text-sm leading-relaxed text-zinc-300 font-normal">
                      <span className="font-semibold text-zinc-500 mr-2">{String.fromCharCode(65 + index)})</span>
                      {opt.text}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 flex justify-end">
        <Button 
          onClick={handleSubmit} 
          disabled={loading}
          size="lg"
          className="bg-indigo-600 hover:bg-indigo-700 px-8"
        >
          {loading ? "Corrigindo..." : "Enviar Respostas"}
        </Button>
      </div>
    </div>
  );
}
