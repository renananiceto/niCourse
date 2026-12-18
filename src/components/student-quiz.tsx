"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle, XCircle, RefreshCcw, ArrowRight, PlayCircle, Award } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { LoadingModal } from "@/components/ui/loading-modal";

type StudentQuizProps = {
  quiz: any;
  previousAttempt?: any;
  onAttemptSaved: (attempt: any) => void;
  onBackToVideo?: () => void;
  onGoToNextLesson?: () => void;
  hasNextLesson?: boolean;
};

export function StudentQuiz({
  quiz,
  previousAttempt,
  onAttemptSaved,
  onBackToVideo,
  onGoToNextLesson,
  hasNextLesson = false,
}: StudentQuizProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [localResult, setLocalResult] = useState<any>(null);
  const [retryMode, setRetryMode] = useState(false);

  // Reset local state when switching to a different quiz
  useEffect(() => {
    setAnswers({});
    setError("");
    setLocalResult(null);
    setRetryMode(false);
  }, [quiz?.id]);

  const handleSubmit = async () => {
    const unanswered = quiz.questions.filter((q: any) => !answers[q.id]);
    if (unanswered.length > 0) {
      setError("Por favor, responda todas as questões antes de enviar.");
      toast.warning("Responda todas as questões antes de enviar.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/student/quiz/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Erro ao corrigir o exercício.");
      }

      const attemptResult = await res.json();
      const normalizedAttempt = {
        ...attemptResult,
        quizId: attemptResult.quizId || quiz.id,
      };

      setLocalResult(normalizedAttempt);
      setRetryMode(false);
      onAttemptSaved(normalizedAttempt);

      if (normalizedAttempt.passed) {
        toast.success(
          `Parabéns! Você tirou ${normalizedAttempt.score.toFixed(1)} e concluiu a aula!`
        );
      } else {
        toast.error(
          `Você tirou ${normalizedAttempt.score.toFixed(1)}. Nota mínima: ${quiz.minScore}. Tente novamente!`
        );
      }
    } catch (err: any) {
      setError(err.message || "Erro ao corrigir o exercício.");
      toast.error(err.message || "Erro ao corrigir o exercício.");
    } finally {
      setLoading(false);
    }
  };

  const attemptToDisplay = retryMode ? null : localResult || previousAttempt;

  if (attemptToDisplay) {
    const scoreValue =
      typeof attemptToDisplay.score === "number" ? attemptToDisplay.score : Number(attemptToDisplay.score || 0);
    const hasCounts =
      typeof attemptToDisplay.correctAnswers === "number" &&
      typeof attemptToDisplay.totalQuestions === "number";

    return (
      <Card
        className={`mt-4 border-2 ${
          attemptToDisplay.passed
            ? "border-emerald-500/50 bg-emerald-500/5"
            : "border-red-500/50 bg-red-500/5"
        }`}
      >
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto mb-2 flex items-center justify-center h-16 w-16 rounded-full bg-zinc-950 ring-2 ring-zinc-800">
            {attemptToDisplay.passed ? (
              <CheckCircle className="h-9 w-9 text-emerald-500" />
            ) : (
              <XCircle className="h-9 w-9 text-red-500" />
            )}
          </div>
          <CardTitle className="text-2xl text-white">
            {attemptToDisplay.passed ? "Parabéns! Você foi aprovado!" : "Você não atingiu a nota mínima"}
          </CardTitle>
          <CardDescription className="text-zinc-300 text-base space-y-1">
            <span className="block">
              Sua nota foi <strong className="text-white text-xl">{scoreValue.toFixed(1)}</strong> / 10{" "}
              <span className="text-zinc-400 text-sm">(mínimo: {quiz.minScore})</span>
            </span>
            {hasCounts && (
              <span className="block text-sm text-zinc-400">
                Você acertou{" "}
                <strong className="text-zinc-200">
                  {attemptToDisplay.correctAnswers} de {attemptToDisplay.totalQuestions}
                </strong>{" "}
                questões.
              </span>
            )}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col items-center gap-4 pt-2 pb-6">
          {attemptToDisplay.passed ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-4 py-1.5 text-xs sm:text-sm font-medium text-emerald-300">
                <Award className="h-4 w-4" />
                Aula marcada como concluída! (+100 pontos no exercício)
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto pt-2">
                {hasNextLesson && onGoToNextLesson ? (
                  <Button
                    onClick={onGoToNextLesson}
                    className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-6"
                  >
                    Ir para Próxima Aula
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Link href="/student" className="w-full sm:w-auto">
                    <Button className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-6">
                      Voltar para Meus Cursos
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                )}

                {onBackToVideo && (
                  <Button
                    variant="outline"
                    onClick={onBackToVideo}
                    className="w-full sm:w-auto border-zinc-700 text-zinc-200 hover:bg-zinc-800"
                  >
                    <PlayCircle className="h-4 w-4 mr-2" />
                    Voltar ao Vídeo
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto pt-2">
              <Button
                onClick={() => {
                  setRetryMode(true);
                  setLocalResult(null);
                  setAnswers({});
                }}
                className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white px-6"
              >
                <RefreshCcw className="h-4 w-4 mr-2" />
                Tentar Novamente
              </Button>

              {onBackToVideo && (
                <Button
                  variant="outline"
                  onClick={onBackToVideo}
                  className="w-full sm:w-auto border-zinc-700 text-zinc-200 hover:bg-zinc-800"
                >
                  <PlayCircle className="h-4 w-4 mr-2" />
                  Rever Vídeo da Aula
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mt-4">
      <LoadingModal
        open={loading}
        status="loading"
        title="Corrigindo suas respostas..."
        description="Estamos avaliando o exercício e registrando sua pontuação."
        stepText="Calculando nota"
      />
      <div className="mb-6">
        <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">{quiz.title}</h3>
        <p className="text-sm sm:text-base text-zinc-400">
          Responda aos exercícios abaixo para validar seu aprendizado. (Nota mínima: {quiz.minScore})
        </p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-md mb-6 text-sm">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {quiz.questions.map((q: any, i: number) => (
          <Card key={q.id} className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg leading-relaxed text-zinc-200">
                <span className="text-indigo-400 mr-2">{i + 1}.</span> {q.text}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={answers[q.id] || ""}
                onValueChange={(val) => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                className="space-y-3"
              >
                {q.options.map((opt: any, index: number) => {
                  const isSelected = answers[q.id] === opt.id;
                  return (
                    <div
                      key={opt.id}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                      className={`flex items-start space-x-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-indigo-600/15 border-indigo-500"
                          : "bg-zinc-950 border-zinc-800 hover:border-zinc-700"
                      }`}
                    >
                      <RadioGroupItem value={opt.id} id={opt.id} className="mt-1" />
                      <Label
                        htmlFor={opt.id}
                        className="flex-1 cursor-pointer text-sm leading-relaxed text-zinc-200 font-normal"
                      >
                        <span className="font-semibold text-zinc-400 mr-2">
                          {String.fromCharCode(65 + index)})
                        </span>
                        {opt.text}
                      </Label>
                    </div>
                  );
                })}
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
          className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 px-8 text-white"
        >
          {loading ? "Corrigindo..." : "Enviar Respostas"}
        </Button>
      </div>
    </div>
  );
}
