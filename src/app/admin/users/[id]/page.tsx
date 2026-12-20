"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle, GraduationCap, Clock, Building2, Check, KeyRound, Copy, X, FileText } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { LoadingModal } from "@/components/ui/loading-modal";

export default function AdminUserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [companies, setCompanies] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("NONE");
  const [updatingCompany, setUpdatingCompany] = useState(false);

  const [allCourses, setAllCourses] = useState<Array<{ id: string; title: string }>>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [updatingCourses, setUpdatingCourses] = useState(false);

  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetResult, setResetResult] = useState<{
    generatedPassword: string;
    emailSent: boolean;
  } | null>(null);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const [res, compRes, coursesRes] = await Promise.all([
          fetch(`/api/admin/users/${id}/details`),
          fetch("/api/admin/companies"),
          fetch("/api/courses"),
        ]);
        if (res.ok) {
          const json = await res.json();
          setData(json);
          setSelectedCompanyId(json.user?.companyId || "NONE");
          setSelectedCourseIds(
            Array.isArray(json.user?.enrolledCourses)
              ? json.user.enrolledCourses.map((c: any) => c.id)
              : []
          );
        }
        if (compRes.ok) {
          const compJson = await compRes.json();
          setCompanies(Array.isArray(compJson) ? compJson : []);
        }
        if (coursesRes.ok) {
          const coursesJson = await coursesRes.json();
          setAllCourses(
            Array.isArray(coursesJson)
              ? coursesJson.map((c: any) => ({ id: c.id, title: c.title }))
              : []
          );
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const toggleStudentCourse = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((cid) => cid !== courseId) : [...prev, courseId]
    );
  };

  const handleResetStudentPassword = async () => {
    const confirmed = confirm(
      `Deseja gerar uma nova senha aleatória para ${data?.user?.name} e enviá-la por e-mail para ${data?.user?.email}? A senha atual do aluno deixará de funcionar.`
    );
    if (!confirmed) return;

    setResettingPassword(true);
    try {
      const res = await fetch(`/api/admin/users/${id}/reset-password`, {
        method: "POST",
      });
      if (res.ok) {
        const result = await res.json();
        setResetResult({
          generatedPassword: result.generatedPassword,
          emailSent: result.emailSent,
        });
        toast.success(
          result.emailSent
            ? "Nova senha gerada e enviada por e-mail!"
            : "Nova senha gerada (e-mail não enviado)."
        );
      } else {
        toast.error("Erro ao gerar nova senha.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro de conexão.");
    } finally {
      setResettingPassword(false);
    }
  };

  const handleSaveStudentCourses = async () => {
    setUpdatingCourses(true);
    try {
      const res = await fetch(`/api/admin/users/${id}/courses`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseIds: selectedCourseIds }),
      });
      if (res.ok) {
        const updated = await res.json();
        setData((prev: any) => ({
          ...prev,
          user: { ...prev.user, enrolledCourses: updated.enrolledCourses },
        }));
        toast.success("Cursos individuais do aluno atualizados!");
      } else {
        toast.error("Erro ao atualizar cursos do aluno.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro de conexão.");
    } finally {
      setUpdatingCourses(false);
    }
  };

  const handleUpdateCompany = async () => {
    setUpdatingCompany(true);
    try {
      const res = await fetch(`/api/admin/users/${id}/company`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: selectedCompanyId }),
      });
      if (res.ok) {
        const updated = await res.json();
        setData((prev: any) => ({
          ...prev,
          user: { ...prev.user, companyId: updated.companyId, company: updated.company },
        }));
        toast.success("Empresa do aluno atualizada!");
      } else {
        toast.error("Erro ao atualizar empresa do aluno.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro de conexão.");
    } finally {
      setUpdatingCompany(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (!data || !data.user) {
    return <div className="p-8 text-center text-red-500">Aluno não encontrado.</div>;
  }

  const { user, metrics, courseProgress, quizHistory } = data;

  return (
    <div className="p-8 max-w-7xl mx-auto w-full space-y-8 pb-24">
      <LoadingModal
        open={updatingPlan || updatingCompany || updatingCourses || resettingPassword}
        status="loading"
        title={
          resettingPassword
            ? "Gerando e enviando nova senha..."
            : updatingCourses
            ? "Salvando cursos do aluno..."
            : updatingCompany
            ? "Atualizando empresa do aluno..."
            : "Atualizando plano do aluno..."
        }
        description="Salvando a nova configuração de acesso na plataforma."
        stepText="Processando alteração"
      />

      {resetResult && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h3 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-indigo-400" />
                Nova Senha Provisória
              </h3>
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-zinc-300">
              {resetResult.emailSent
                ? `Uma nova senha provisória foi enviada automaticamente para ${user.email}.`
                : "A nova senha foi salva, mas o e-mail não pôde ser enviado. Copie abaixo para enviar ao aluno:"}
            </p>

            <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-4 text-center space-y-1">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Senha gerada</p>
              <p className="font-mono text-2xl font-bold tracking-widest text-indigo-400">
                {resetResult.generatedPassword}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Olá ${user.name}! Sua nova senha provisória na niCourse é: ${resetResult.generatedPassword}\nAcesse em: https://ni-course.vercel.app/login`
                  );
                  toast.success("Nova senha copiada!");
                }}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-zinc-700 text-sm text-zinc-200 hover:bg-zinc-800"
              >
                <Copy className="h-4 w-4" />
                Copiar Mensagem
              </button>
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-700 text-sm font-medium text-white"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Header */}
      <div>
        <Link 
          href="/admin/users"
          className="inline-flex items-center text-sm text-zinc-400 hover:text-zinc-100 transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Voltar para Gestão de Alunos
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-100">{user.name}</h1>
            <p className="text-zinc-400 mt-1">{user.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <Building2 className="h-4 w-4 text-indigo-400" />
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="h-8 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="NONE">Sem empresa (Acesso Geral)</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleUpdateCompany}
                disabled={updatingCompany}
                className="h-8 px-3 rounded-md bg-indigo-600 hover:bg-indigo-700 text-xs font-medium text-white transition-colors"
              >
                Salvar Empresa
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/admin/users/${id}/report`}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-xs sm:text-sm font-medium text-white transition-colors"
            >
              <FileText className="h-4 w-4" />
              Baixar Histórico (PDF)
            </Link>
            <button
              type="button"
              onClick={handleResetStudentPassword}
              disabled={resettingPassword}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-xs sm:text-sm font-medium text-indigo-300 transition-colors"
            >
              <KeyRound className="h-4 w-4" />
              Reenviar Nova Senha
            </button>
            <Badge variant={user.status === "ACTIVE" ? "default" : "destructive"} className="px-3 py-1 text-sm w-fit">
              {user.status === "ACTIVE" ? "Conta Ativa" : "Conta Bloqueada"}
            </Badge>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Progresso Geral</CardTitle>
            <CheckCircle className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">{metrics.platformProgressPercentage}%</div>
            <p className="text-xs text-zinc-500 mt-1">
              {metrics.completedLessons} de {metrics.totalLessons} aulas concluídas
            </p>
            <Progress value={metrics.platformProgressPercentage} className="h-1.5 mt-3 bg-zinc-800 [&>div]:bg-indigo-500" />
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Média de Notas</CardTitle>
            <GraduationCap className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">{metrics.averageScore.toFixed(1)}</div>
            <p className="text-xs text-zinc-500 mt-1">
              Baseado em {metrics.totalQuizzesTaken} testes
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Testes Realizados</CardTitle>
            <BookOpen className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">{metrics.totalQuizzesTaken}</div>
            <p className="text-xs text-zinc-500 mt-1">
              Quizzes finalizados pelo aluno
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Data de Matrícula</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">
              {new Date(user.createdAt).toLocaleDateString('pt-BR')}
            </div>
            <div className="flex flex-col mt-2 space-y-2">
              <p className="text-xs text-zinc-500">
                Expira: {user.planExpiresAt ? new Date(user.planExpiresAt).toLocaleDateString('pt-BR') : 'Vitalício'}
              </p>
              <button 
                onClick={async () => {
                  const isCurrentlyLifetime = user.planExpiresAt === null;
                  const confirmed = confirm(isCurrentlyLifetime 
                    ? "Deseja remover o acesso vitalício e definir o plano para expirar em 30 dias?" 
                    : "Deseja tornar o acesso deste aluno vitalício?");
                  if (!confirmed) return;
                  
                  setUpdatingPlan(true);
                  try {
                    const res = await fetch(`/api/admin/users/${id}/plan`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ isLifetime: !isCurrentlyLifetime })
                    });
                    if (res.ok) {
                      window.location.reload();
                    } else {
                      setUpdatingPlan(false);
                    }
                  } catch (e) {
                    console.error(e);
                    setUpdatingPlan(false);
                  }
                }}
                className="text-xs w-full text-center py-1.5 px-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
              >
                Mudar para {user.planExpiresAt ? "Vitalício" : "Mensal (30 dias)"}
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Individual Courses Access Card */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-400" />
              Cursos Individuais do Aluno
            </CardTitle>
            <CardDescription className="text-zinc-400 mt-1">
              {user.company
                ? `Este aluno já recebe todos os cursos da empresa "${user.company.name}". Você também pode liberar cursos extras individuais abaixo.`
                : "Como este aluno não pertence a nenhuma empresa, selecione exatamente quais cursos ele poderá assistir."}
            </CardDescription>
          </div>
          <button
            type="button"
            onClick={handleSaveStudentCourses}
            disabled={updatingCourses}
            className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-700 text-sm font-medium text-white transition-colors shrink-0 w-full sm:w-auto"
          >
            Salvar Cursos
          </button>
        </CardHeader>
        <CardContent>
          {allCourses.length === 0 ? (
            <p className="text-sm text-zinc-500">Nenhum curso cadastrado.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {allCourses.map((course) => {
                const selected = selectedCourseIds.includes(course.id);
                return (
                  <button
                    type="button"
                    key={course.id}
                    onClick={() => toggleStudentCourse(course.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-lg border text-left text-sm transition-all ${
                      selected
                        ? "bg-indigo-600/15 border-indigo-500 text-indigo-200"
                        : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? "bg-indigo-600 border-indigo-500 text-white"
                          : "border-zinc-600"
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate">{course.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Course Progress Section */}
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle>Progresso por Curso</CardTitle>
            <CardDescription className="text-zinc-400">Acompanhamento detalhado do consumo de vídeos.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {courseProgress.length === 0 ? (
                <p className="text-sm text-zinc-500 text-center py-4">Nenhum curso disponível.</p>
              ) : (
                courseProgress.map((cp: any) => (
                  <div key={cp.id} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-zinc-200">{cp.title}</span>
                      <span className="text-indigo-400 font-bold">{cp.percentage}%</span>
                    </div>
                    <Progress value={cp.percentage} className="h-2 bg-zinc-950 [&>div]:bg-indigo-500" />
                    <p className="text-xs text-zinc-500 text-right">
                      {cp.completedLessons} / {cp.totalLessons} aulas
                    </p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quiz History Section */}
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle>Histórico de Avaliações</CardTitle>
            <CardDescription className="text-zinc-400">Últimos testes e quizzes realizados.</CardDescription>
          </CardHeader>
          <CardContent>
            {quizHistory.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-zinc-800 rounded-lg">
                <GraduationCap className="h-8 w-8 text-zinc-600 mx-auto mb-3" />
                <p className="text-sm text-zinc-500">Este aluno ainda não realizou nenhuma avaliação.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800 hover:bg-zinc-900/50">
                    <TableHead className="text-zinc-400">Avaliação</TableHead>
                    <TableHead className="text-zinc-400 text-right">Nota</TableHead>
                    <TableHead className="text-zinc-400 text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quizHistory.map((attempt: any) => (
                    <TableRow key={attempt.id} className="border-zinc-800 hover:bg-zinc-950">
                      <TableCell className="font-medium text-zinc-300">
                        {attempt.quiz?.title || "Quiz Excluído"}
                        <div className="text-xs text-zinc-500 mt-1">
                          {new Date(attempt.createdAt).toLocaleDateString('pt-BR')}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-bold text-zinc-200">
                        {attempt.score.toFixed(1)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={attempt.passed ? "default" : "destructive"} className={attempt.passed ? "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20" : ""}>
                          {attempt.passed ? "Aprovado" : "Reprovado"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
