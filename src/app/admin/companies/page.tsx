"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Plus, Pencil, Trash2, Users, BookOpen, X, Check, Globe, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LoadingModal } from "@/components/ui/loading-modal";

type CourseOption = {
  id: string;
  title: string;
};

type CompanyItem = {
  id: string;
  name: string;
  courses: CourseOption[];
  _count: {
    users: number;
    courses: number;
  };
};

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [generalAccess, setGeneralAccess] = useState<{ userCount: number; courses: CourseOption[] }>({
    userCount: 0,
    courses: [],
  });
  const [editingGeneral, setEditingGeneral] = useState(false);
  const [editGeneralCourseIds, setEditGeneralCourseIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Create form state
  const [newName, setNewName] = useState("");
  const [newCourseIds, setNewCourseIds] = useState<string[]>([]);

  // Edit modal state
  const [editingCompany, setEditingCompany] = useState<CompanyItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editCourseIds, setEditCourseIds] = useState<string[]>([]);

  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [compRes, coursesRes, generalRes] = await Promise.all([
        fetch("/api/admin/companies"),
        fetch("/api/courses"),
        fetch("/api/admin/companies/general"),
      ]);
      if (compRes.ok) {
        setCompanies(await compRes.json());
      }
      if (coursesRes.ok) {
        const allCourses = await coursesRes.json();
        setCourses(allCourses.map((c: any) => ({ id: c.id, title: c.title })));
      }
      if (generalRes.ok) {
        setGeneralAccess(await generalRes.json());
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro ao carregar empresas e cursos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleCourseInList = (courseId: string, list: string[], setter: (ids: string[]) => void) => {
    if (list.includes(courseId)) {
      setter(list.filter((id) => id !== courseId));
    } else {
      setter([...list, courseId]);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error("Informe o nome da empresa.");
      return;
    }

    setActionMessage("Criando empresa...");
    try {
      const res = await fetch("/api/admin/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          courseIds: newCourseIds,
        }),
      });

      if (!res.ok) {
        const msg = await res.text();
        toast.error(msg || "Erro ao criar empresa.");
        return;
      }

      toast.success("Empresa criada com sucesso!");
      setNewName("");
      setNewCourseIds([]);
      await loadData();
    } catch (error) {
      console.error(error);
      toast.error("Erro de conexão ao criar empresa.");
    } finally {
      setActionMessage(null);
    }
  };

  const openEditModal = (company: CompanyItem) => {
    setEditingCompany(company);
    setEditName(company.name);
    setEditCourseIds(company.courses.map((c) => c.id));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany || !editName.trim()) return;

    setActionMessage("Salvando alterações da empresa...");
    try {
      const res = await fetch(`/api/admin/companies/${editingCompany.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          courseIds: editCourseIds,
        }),
      });

      if (!res.ok) {
        const msg = await res.text();
        toast.error(msg || "Erro ao atualizar empresa.");
        return;
      }

      toast.success("Empresa atualizada com sucesso!");
      setEditingCompany(null);
      await loadData();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao atualizar empresa.");
    } finally {
      setActionMessage(null);
    }
  };

  const openEditGeneralModal = () => {
    setEditGeneralCourseIds(generalAccess.courses.map((c) => c.id));
    setEditingGeneral(true);
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage("Salvando cursos para alunos sem empresa...");
    try {
      const res = await fetch("/api/admin/companies/general", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseIds: editGeneralCourseIds }),
      });

      if (!res.ok) {
        toast.error("Erro ao atualizar cursos gerais.");
        return;
      }

      setGeneralAccess(await res.json());
      toast.success("Cursos para alunos sem empresa atualizados!");
      setEditingGeneral(false);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao atualizar cursos gerais.");
    } finally {
      setActionMessage(null);
    }
  };

  const handleDeleteCompany = async (company: CompanyItem) => {
    const confirmed = confirm(
      `Deseja excluir a empresa "${company.name}"? Os alunos vinculados a ela não serão excluídos, mas ficarão sem empresa.`
    );
    if (!confirmed) return;

    setActionMessage("Excluindo empresa...");
    try {
      const res = await fetch(`/api/admin/companies/${company.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Erro ao excluir empresa.");
        return;
      }
      toast.success("Empresa excluída.");
      await loadData();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao excluir empresa.");
    } finally {
      setActionMessage(null);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto w-full space-y-8 pb-20">
      <LoadingModal
        open={Boolean(actionMessage)}
        status="loading"
        title={actionMessage || "Processando..."}
        description="Aguarde enquanto sincronizamos as permissões da empresa."
        stepText="Atualizando acessos"
      />

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-zinc-100 flex items-center gap-3">
          <Building2 className="h-7 w-7 text-indigo-400" />
          Gestão de Empresas
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 mt-1">
          Agrupe alunos por empresa e defina exatamente quais cursos cada empresa pode acessar.
        </p>
      </div>

      {/* Create New Company Card */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-lg">Nova Empresa</CardTitle>
          <CardDescription className="text-zinc-400">
            Cadastre uma empresa e selecione os cursos liberados para os alunos dela.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateCompany} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="company-name" className="text-zinc-300">
                Nome da Empresa
              </Label>
              <Input
                id="company-name"
                placeholder="Ex: Empresa A, Empresa B..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="bg-zinc-950 border-zinc-800 text-white"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300">Cursos Liberados para esta Empresa</Label>
              {courses.length === 0 ? (
                <p className="text-xs text-zinc-500">Nenhum curso cadastrado ainda.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                  {courses.map((course) => {
                    const selected = newCourseIds.includes(course.id);
                    return (
                      <button
                        type="button"
                        key={course.id}
                        onClick={() => toggleCourseInList(course.id, newCourseIds, setNewCourseIds)}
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
            </div>

            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Criar Empresa
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* General Access (Students without a Company) */}
      <Card className="bg-zinc-900 border-indigo-500/30">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg text-zinc-100 flex items-center gap-2">
                <Globe className="h-5 w-5 text-cyan-400" />
                Alunos sem Empresa (Acesso Geral)
              </CardTitle>
              <CardDescription className="text-zinc-400 mt-1">
                Escolha exatamente quais cursos os alunos que não pertencem a nenhuma empresa podem assistir.
              </CardDescription>
              <div className="flex items-center gap-4 text-xs text-zinc-400 mt-2">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-cyan-400" />
                  {generalAccess.userCount} aluno(s) sem empresa
                </span>
                <span className="flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
                  {generalAccess.courses.length} curso(s) liberado(s)
                </span>
              </div>
            </div>
            <Button
              size="sm"
              onClick={openEditGeneralModal}
              className="bg-indigo-600 hover:bg-indigo-700 text-white w-full sm:w-auto shrink-0"
            >
              <Pencil className="h-3.5 w-3.5 mr-1.5" />
              Selecionar Cursos
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
            Cursos liberados para alunos sem empresa
          </p>
          {generalAccess.courses.length === 0 ? (
            <p className="text-xs text-zinc-500 italic">
              Nenhum curso liberado — alunos sem empresa não verão nenhum curso.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {generalAccess.courses.map((c) => (
                <Badge
                  key={c.id}
                  variant="secondary"
                  className="bg-zinc-950 border border-zinc-800 text-zinc-300 font-normal"
                >
                  {c.title}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Companies List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-zinc-100">
          Empresas Cadastradas ({companies.length})
        </h2>

        {loading ? (
          <div className="text-zinc-400 text-sm">Carregando empresas...</div>
        ) : companies.length === 0 ? (
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="py-12 text-center text-zinc-500">
              Nenhuma empresa cadastrada ainda. Crie sua primeira empresa acima.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {companies.map((company) => (
              <Card key={company.id} className="bg-zinc-900 border-zinc-800 flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/admin/companies/${company.id}`} className="hover:text-indigo-400 transition-colors">
                        <CardTitle className="text-lg text-zinc-100 hover:text-indigo-400 transition-colors">
                          {company.name}
                        </CardTitle>
                      </Link>
                      <div className="flex items-center gap-4 text-xs text-zinc-400 mt-2">
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-indigo-400" />
                          {company._count.users} aluno(s)
                        </span>
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
                          {company._count.courses} curso(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Link href={`/admin/companies/${company.id}`}>
                        <Button
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700 text-white"
                        >
                          <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
                          Ver Perfil
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditModal(company)}
                        className="border-zinc-700 text-zinc-300 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5 mr-1.5" />
                        Editar
                      </Button>
                      <Button
                        size="icon"
                        variant="destructive"
                        onClick={() => handleDeleteCompany(company)}
                        className="h-8 w-8 bg-red-900/20 text-red-400 hover:bg-red-900/40 border border-red-900/30"
                        title="Excluir empresa"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
                    Cursos com acesso liberado
                  </p>
                  {company.courses.length === 0 ? (
                    <p className="text-xs text-zinc-500 italic">Nenhum curso atribuído ainda.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {company.courses.map((c) => (
                        <Badge
                          key={c.id}
                          variant="secondary"
                          className="bg-zinc-950 border border-zinc-800 text-zinc-300 font-normal"
                        >
                          {c.title}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Edit General Access Modal */}
      {editingGeneral && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-zinc-100">Alunos sem Empresa (Acesso Geral)</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Marque os cursos que alunos sem empresa podem assistir.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingGeneral(false)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGeneral} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-zinc-300">Cursos Liberados</Label>
                {courses.length === 0 ? (
                  <p className="text-xs text-zinc-500">Nenhum curso cadastrado ainda.</p>
                ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                    {courses.map((course) => {
                      const selected = editGeneralCourseIds.includes(course.id);
                      return (
                        <button
                          type="button"
                          key={course.id}
                          onClick={() =>
                            toggleCourseInList(course.id, editGeneralCourseIds, setEditGeneralCourseIds)
                          }
                          className={`w-full flex items-center gap-2.5 p-3 rounded-lg border text-left text-sm transition-all ${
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

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingGeneral(false)}
                  className="border-zinc-700 text-zinc-300"
                >
                  Cancelar
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  Salvar Seleção
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Company Modal */}
      {editingCompany && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h3 className="text-lg font-bold text-zinc-100">Editar Empresa</h3>
              <button
                type="button"
                onClick={() => setEditingCompany(null)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-zinc-300">Nome da Empresa</Label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="bg-zinc-950 border-zinc-800 text-white"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-300">Cursos Liberados</Label>
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {courses.map((course) => {
                    const selected = editCourseIds.includes(course.id);
                    return (
                      <button
                        type="button"
                        key={course.id}
                        onClick={() => toggleCourseInList(course.id, editCourseIds, setEditCourseIds)}
                        className={`w-full flex items-center gap-2.5 p-3 rounded-lg border text-left text-sm transition-all ${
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
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingCompany(null)}
                  className="border-zinc-700 text-zinc-300"
                >
                  Cancelar
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  Salvar Alterações
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
