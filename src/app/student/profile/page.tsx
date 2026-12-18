import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Flame,
  GraduationCap,
  KeyRound,
  Lock,
  Sparkles,
  Trophy,
} from "lucide-react";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default async function StudentProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const [user, completedLessons, passedQuizzes, totalAttempts] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        planExpiresAt: true,
        createdAt: true,
        company: { select: { name: true } },
      },
    }),
    db.lessonProgress.count({
      where: { userId: session.user.id, completed: true },
    }),
    db.quizAttempt.count({
      where: { userId: session.user.id, passed: true },
    }),
    db.quizAttempt.count({
      where: { userId: session.user.id },
    }),
  ]);

  if (!user) {
    redirect("/login");
  }

  const points = completedLessons * 25 + passedQuizzes * 100;
  const level = Math.floor(points / 150) + 1;
  const pointsInCurrentLevel = points % 150;
  const levelProgress = Math.round((pointsInCurrentLevel / 150) * 100);
  const pointsToNextLevel = 150 - pointsInCurrentLevel;

  const achievements = [
    {
      id: "first-lesson",
      title: "Primeiro Passo",
      description: "Conclua sua primeira aula na plataforma.",
      unlocked: completedLessons >= 1,
      icon: BookOpen,
    },
    {
      id: "five-lessons",
      title: "Ritmo Constante",
      description: "Conclua 5 ou mais aulas.",
      unlocked: completedLessons >= 5,
      icon: Flame,
    },
    {
      id: "first-quiz",
      title: "Aprovado no Teste",
      description: "Seja aprovado em pelo menos 1 exercício.",
      unlocked: passedQuizzes >= 1,
      icon: GraduationCap,
    },
    {
      id: "level-3",
      title: "Estudante Destaque",
      description: "Alcance o Nível 3 (300+ pontos).",
      unlocked: level >= 3,
      icon: Trophy,
    },
  ];

  const daysRemaining = user.planExpiresAt
    ? Math.max(0, Math.ceil((user.planExpiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-4xl space-y-8 pb-16">
      <div>
        <Link
          href="/student"
          className="inline-flex items-center text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Voltar para Meus Cursos
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Meu Perfil</h1>
        <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400 mt-1">
          Acompanhe sua pontuação, nível, conquistas e detalhes do seu plano.
        </p>
      </div>

      {/* Profile Overview Card */}
      <Card className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
        <CardContent className="pt-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">{user.name}</h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{user.email}</p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <Badge className="bg-indigo-600 text-white">Nível {level}</Badge>
                <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  <Sparkles className="h-3 w-3 mr-1" />
                  {points} pontos
                </Badge>
                {user.company && (
                  <Badge variant="outline" className="border-zinc-300 dark:border-zinc-700">
                    <Building2 className="h-3 w-3 mr-1" />
                    {user.company.name}
                  </Badge>
                )}
              </div>
            </div>

            <Link
              href="/student/settings"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
            >
              <KeyRound className="h-4 w-4" />
              Alterar Senha
            </Link>
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="text-zinc-500 dark:text-zinc-400">
                Progresso para o Nível {level + 1}
              </span>
              <span className="font-semibold text-emerald-600 dark:text-[#5ce1a6]">
                Faltam {pointsToNextLevel} pontos
              </span>
            </div>
            <Progress value={levelProgress} className="h-2.5 bg-zinc-200 dark:bg-zinc-800 [&>div]:bg-[#5ce1a6]" />
            <p className="text-xs text-zinc-500">
              Você ganha <strong>+25 pontos</strong> por aula concluída e <strong>+100 pontos</strong> por exercício aprovado.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4">
              <p className="text-xs text-zinc-500">Aulas Concluídas</p>
              <p className="text-2xl font-bold mt-1">{completedLessons}</p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4">
              <p className="text-xs text-zinc-500">Testes Aprovados</p>
              <p className="text-2xl font-bold mt-1">{passedQuizzes}</p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4">
              <p className="text-xs text-zinc-500">Tentativas de Quiz</p>
              <p className="text-2xl font-bold mt-1">{totalAttempts}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Achievements Section */}
      <section id="conquistas" className="scroll-mt-20">
        <Card className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-emerald-500" />
              Minhas Conquistas
            </CardTitle>
            <CardDescription className="text-zinc-500 dark:text-zinc-400">
              Conquistas desbloqueadas conforme você avança nos cursos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {achievements.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3.5 rounded-xl border p-4 transition-all ${
                      item.unlocked
                        ? "border-emerald-500/40 bg-emerald-500/5"
                        : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/60 opacity-65"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        item.unlocked
                          ? "bg-emerald-500/15 text-emerald-500"
                          : "bg-zinc-200 dark:bg-zinc-800 text-zinc-500"
                      }`}
                    >
                      {item.unlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold">{item.title}</h3>
                        {item.unlocked && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Plan Section */}
      <section id="plano" className="scroll-mt-20">
        <Card className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-indigo-400" />
              Meu Plano de Estudos
            </CardTitle>
            <CardDescription className="text-zinc-500 dark:text-zinc-400">
              Informações da sua matrícula e vigência de acesso.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4">
                <p className="text-xs text-zinc-500">Tipo de Acesso</p>
                <p className="text-base font-bold mt-1">
                  {user.planExpiresAt ? "Plano com Validade" : "Acesso Vitalício"}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4">
                <p className="text-xs text-zinc-500">Validade</p>
                <p className="text-base font-bold mt-1">
                  {user.planExpiresAt
                    ? user.planExpiresAt.toLocaleDateString("pt-BR")
                    : "Sem expiração"}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4">
                <p className="text-xs text-zinc-500">Tempo Restante</p>
                <p className="text-base font-bold mt-1">
                  {daysRemaining !== null ? `${daysRemaining} dia(s)` : "Ilimitado"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
