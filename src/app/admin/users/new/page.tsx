"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserPlus, CheckCircle, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { LoadingModal } from "@/components/ui/loading-modal";

export default function NewUserPage() {
  const router = useRouter();
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isLifetime, setIsLifetime] = useState(false);
  const [companyId, setCompanyId] = useState("NONE");
  const [companies, setCompanies] = useState<Array<{ id: string; name: string }>>([]);
  const [courses, setCourses] = useState<Array<{ id: string; title: string }>>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/companies").then((res) => (res.ok ? res.json() : [])),
      fetch("/api/courses").then((res) => (res.ok ? res.json() : [])),
    ])
      .then(([compData, courseData]) => {
        setCompanies(Array.isArray(compData) ? compData : []);
        setCourses(
          Array.isArray(courseData)
            ? courseData.map((c: any) => ({ id: c.id, title: c.title }))
            : []
        );
      })
      .catch(() => {});
  }, []);

  const toggleCourse = (id: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(id) ? prev.filter((cid) => cid !== id) : [...prev, id]
    );
  };
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdUser, setCreatedUser] = useState<{
    name: string;
    email: string;
    generatedPassword: string;
    emailSent?: boolean;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }
    
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          isLifetime,
          companyId,
          courseIds: selectedCourseIds,
        }),
      });

      if (!res.ok) {
        const errorMsg = await res.text();
        throw new Error(errorMsg || "Erro ao criar aluno");
      }

      const data = await res.json();
      setCreatedUser(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message === "Email already exists" ? "Este email já está cadastrado." : err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCredentials = () => {
    if (createdUser) {
      const text = `Olá ${createdUser.name}! Seu acesso foi liberado.\nEmail: ${createdUser.email}\nSenha: ${createdUser.generatedPassword}`;
      navigator.clipboard.writeText(text);
      toast.success("Credenciais copiadas para a área de transferência!");
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto w-full">
      <LoadingModal
        open={loading}
        status="loading"
        title="Criando acesso do aluno..."
        description="Gerando senha segura e configurando o plano de acesso."
        stepText="Cadastrando aluno"
      />
      <div className="mb-8">
        <Link 
          href="/admin/users"
          className="inline-flex items-center text-sm text-zinc-400 hover:text-zinc-100 transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Voltar para Gestão de Alunos
        </Link>
        <h1 className="text-3xl font-bold text-zinc-100">Cadastrar Novo Aluno</h1>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle>Detalhes do Aluno</CardTitle>
          <CardDescription className="text-zinc-400">
            Crie um novo acesso. O aluno receberá um plano mensal padrão de 30 dias, a menos que o acesso vitalício seja marcado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-md mb-6 text-sm">
              {error}
            </div>
          )}

          {createdUser ? (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-6 text-center space-y-4">
              <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto" />
              <h3 className="text-xl font-bold text-zinc-100">Aluno Cadastrado com Sucesso!</h3>
              <p className="text-sm text-zinc-300">
                {createdUser.emailSent
                  ? `E-mail de boas-vindas com a senha provisória enviado para ${createdUser.email}.`
                  : "Atenção: o e-mail automático não foi enviado (verifique SMTP_PASS na Vercel). Copie as credenciais abaixo para enviar manualmente."}
              </p>
              
              <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 text-left space-y-2 mt-4 inline-block mx-auto min-w-[300px]">
                <p className="text-sm text-zinc-400">Email de acesso:</p>
                <p className="font-mono text-zinc-200">{createdUser.email}</p>
                
                <p className="text-sm text-zinc-400 pt-2">Senha temporária (aleatória):</p>
                <p className="font-mono text-xl text-indigo-400 font-bold tracking-widest">{createdUser.generatedPassword}</p>
              </div>
              
              <div className="pt-4 flex justify-center gap-4">
                <Button onClick={handleCopyCredentials} variant="outline" className="border-zinc-700 hover:bg-zinc-800">
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Credenciais
                </Button>
                <Button onClick={() => router.push("/admin/users")} className="bg-indigo-600 hover:bg-indigo-700">
                  Concluir
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label className="text-zinc-300">Nome Completo</Label>
                <Input 
                  placeholder="Ex: João Silva" 
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="bg-zinc-950 border-zinc-800 text-white"
                  autoFocus
                />
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-300">Email de Acesso</Label>
                <Input 
                  type="email"
                  placeholder="aluno@email.com" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="bg-zinc-950 border-zinc-800 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-300">Empresa (Grupo de Acesso)</Label>
                <select
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="NONE">Sem empresa (Acesso apenas a cursos gerais)</option>
                  {companies.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-zinc-500">
                  Se escolher uma empresa, o aluno herda todos os cursos dela. Para alunos sem empresa, selecione os cursos individuais abaixo.
                </p>
              </div>

              {companyId === "NONE" && (
                <div className="space-y-2.5 bg-zinc-950/60 p-4 rounded-lg border border-zinc-800">
                  <Label className="text-zinc-200">Cursos Individuais deste Aluno</Label>
                  <p className="text-xs text-zinc-500">
                    Selecione exatamente quais cursos este aluno poderá assistir.
                  </p>
                  {courses.length === 0 ? (
                    <p className="text-xs text-zinc-500 italic pt-1">Nenhum curso cadastrado ainda.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 max-h-56 overflow-y-auto pr-1">
                      {courses.map((course) => {
                        const selected = selectedCourseIds.includes(course.id);
                        return (
                          <button
                            type="button"
                            key={course.id}
                            onClick={() => toggleCourse(course.id)}
                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left text-sm transition-all ${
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
                </div>
              )}

              <div className="flex items-center space-x-3 bg-zinc-950 p-4 rounded-lg border border-zinc-800">
                <Checkbox 
                  id="lifetime" 
                  checked={isLifetime}
                  onCheckedChange={(checked) => setIsLifetime(checked as boolean)}
                  className="border-zinc-600 data-[state=checked]:bg-indigo-500 data-[state=checked]:border-indigo-500"
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="lifetime"
                    className="text-sm font-medium leading-none text-zinc-200 peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    Conceder Acesso Vitalício
                  </label>
                  <p className="text-xs text-zinc-500">
                    Se desmarcado, o aluno terá exatos 30 dias de acesso (Plano Mensal).
                  </p>
                </div>
              </div>

              <Button 
                type="submit" 
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700"
              >
                {loading ? "Processando..." : (
                  <><UserPlus className="h-4 w-4 mr-2" /> Criar Acesso do Aluno</>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
