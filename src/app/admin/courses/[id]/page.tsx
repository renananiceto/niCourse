"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, ChevronDown, ChevronUp, GripVertical, PlayCircle, Trash2, Pencil, X, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LoadingModal } from "@/components/ui/loading-modal";

export default function CourseEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  
  // State for new module
  const [isAddingModule, setIsAddingModule] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  
  // State for adding lesson
  const [addingLessonToModule, setAddingLessonToModule] = useState<string | null>(null);
  const [newLessonData, setNewLessonData] = useState({ title: "", youtubeUrl: "", duration: "" });

  // State for editing lesson
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [editLessonData, setEditLessonData] = useState({ title: "", youtubeUrl: "", duration: "" });

  // State for accordion
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchCourse();
  }, [id]);

  const fetchCourse = async () => {
    try {
      const res = await fetch(`/api/courses/${id}`);
      if (res.ok) {
        const data = await res.json();
        setCourse(data);
        if (data.modules && data.modules.length > 0 && Object.keys(expandedModules).length === 0) {
          setExpandedModules({ [data.modules[0].id]: true });
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage("Salvando alterações do curso...");
    try {
      const res = await fetch(`/api/courses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: course.title, description: course.description }),
      });
      if (res.ok) {
        toast.success("Curso atualizado com sucesso!");
        router.refresh();
      } else {
        toast.error("Erro ao atualizar curso.");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setActionMessage(null);
    }
  };

  const handleDeleteModule = async (moduleId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Tem certeza que deseja excluir este módulo e todas as suas aulas?")) return;
    setActionMessage("Excluindo módulo...");
    try {
      await fetch(`/api/modules/${moduleId}`, { method: "DELETE" });
      await fetchCourse();
    } catch (error) {
      console.error(error);
    } finally {
      setActionMessage(null);
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleTitle) return;
    setActionMessage("Adicionando novo módulo...");
    try {
      const res = await fetch("/api/modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newModuleTitle, courseId: id }),
      });
      if (res.ok) {
        setNewModuleTitle("");
        setIsAddingModule(false);
        await fetchCourse();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setActionMessage(null);
    }
  };

  const handleAddLesson = async (e: React.FormEvent, moduleId: string) => {
    e.preventDefault();
    if (!newLessonData.title || !newLessonData.youtubeUrl) return;
    setActionMessage("Adicionando nova aula...");
    try {
      const res = await fetch("/api/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newLessonData, moduleId }),
      });
      if (res.ok) {
        setAddingLessonToModule(null);
        setNewLessonData({ title: "", youtubeUrl: "", duration: "" });
        await fetchCourse();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setActionMessage(null);
    }
  };

  const startEditLesson = (lesson: any) => {
    setEditingLessonId(lesson.id);
    setEditLessonData({
      title: lesson.title,
      youtubeUrl: lesson.youtubeUrl,
      duration: lesson.duration.toString(),
    });
  };

  const handleUpdateLesson = async (e: React.FormEvent, lessonId: string) => {
    e.preventDefault();
    setActionMessage("Salvando alterações da aula...");
    try {
      const res = await fetch(`/api/lessons/${lessonId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editLessonData.title,
          youtubeUrl: editLessonData.youtubeUrl,
          duration: editLessonData.duration ? parseInt(editLessonData.duration) : 0,
        }),
      });
      if (res.ok) {
        setEditingLessonId(null);
        await fetchCourse();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setActionMessage(null);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm("Tem certeza que deseja excluir esta aula?")) return;
    setActionMessage("Excluindo aula...");
    try {
      await fetch(`/api/lessons/${lessonId}`, { method: "DELETE" });
      await fetchCourse();
    } catch (error) {
      console.error(error);
    } finally {
      setActionMessage(null);
    }
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => ({
      ...prev,
      [moduleId]: !prev[moduleId]
    }));
  };

  if (loading) {
    return <div className="p-8 text-center text-zinc-400">Carregando curso...</div>;
  }

  if (!course) {
    return <div className="p-8 text-center text-red-500">Curso não encontrado.</div>;
  }

  return (
    <div className="p-8 max-w-5xl mx-auto w-full pb-24">
      <LoadingModal
        open={Boolean(actionMessage)}
        status="loading"
        title={actionMessage || "Processando..."}
        description="Aguarde enquanto sincronizamos as alterações do curso."
        stepText="Atualizando conteúdo"
      />
      <div className="mb-8">
        <Link 
          href="/admin/courses"
          className="inline-flex items-center text-sm text-zinc-400 hover:text-zinc-100 transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Voltar para Cursos
        </Link>
        <h1 className="text-3xl font-bold text-zinc-100">Gerenciar Curso</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Col: Course Details */}
        <div className="lg:col-span-1 space-y-6">
          <form onSubmit={handleUpdateCourse} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
            <h2 className="text-xl font-semibold text-zinc-100 mb-4">Detalhes Básicos</h2>
            <div className="space-y-2">
              <Label className="text-zinc-300">Título</Label>
              <Input 
                value={course.title}
                onChange={(e) => setCourse({...course, title: e.target.value})}
                className="bg-zinc-950 border-zinc-800"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-zinc-300">Descrição</Label>
              <Textarea 
                value={course.description || ""}
                onChange={(e) => setCourse({...course, description: e.target.value})}
                className="bg-zinc-950 border-zinc-800 h-32"
              />
            </div>
            <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700">Salvar Detalhes</Button>
          </form>
        </div>

        {/* Right Col: Curriculum */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-zinc-100">Currículo do Curso</h2>
            {!isAddingModule && (
              <Button onClick={() => setIsAddingModule(true)} variant="outline" className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white">
                <Plus className="h-4 w-4 mr-2" /> Módulo
              </Button>
            )}
          </div>

          {/* Add Module Form */}
          {isAddingModule && (
            <div className="bg-zinc-900 border border-indigo-500/50 rounded-xl p-4 mb-4">
              <form onSubmit={handleAddModule} className="flex gap-3 items-end">
                <div className="flex-1 space-y-1">
                  <Label className="text-zinc-300 text-xs">Nome do Novo Módulo</Label>
                  <Input 
                    placeholder="Ex: Módulo 1 - Introdução"
                    value={newModuleTitle}
                    onChange={e => setNewModuleTitle(e.target.value)}
                    className="bg-zinc-950 border-zinc-800"
                    autoFocus
                  />
                </div>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">Salvar</Button>
                <Button type="button" variant="ghost" onClick={() => setIsAddingModule(false)} className="text-zinc-400 hover:text-white">Cancelar</Button>
              </form>
            </div>
          )}

          {/* Modules List */}
          <div className="space-y-4">
            {course.modules?.length === 0 && (
              <div className="text-center py-12 text-zinc-500 border border-dashed border-zinc-800 rounded-lg">
                Nenhum módulo cadastrado. Clique no botão acima para adicionar.
              </div>
            )}
            
            {course.modules?.map((module: any) => (
              <div key={module.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                {/* Module Header */}
                <div 
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-zinc-800/50 transition-colors"
                  onClick={() => toggleModule(module.id)}
                >
                  <div className="flex items-center gap-3">
                    <GripVertical className="text-zinc-600 h-5 w-5" />
                    <h3 className="font-semibold text-zinc-100">{module.title}</h3>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-medium text-zinc-500 bg-zinc-950 px-2 py-1 rounded-md">
                      {module.lessons?.length || 0} aulas
                    </span>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={(e) => handleDeleteModule(module.id, e)}
                      className="h-8 w-8 text-zinc-500 hover:text-red-400 hover:bg-red-400/10"
                      title="Excluir Módulo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    {expandedModules[module.id] ? <ChevronUp className="text-zinc-400 h-5 w-5" /> : <ChevronDown className="text-zinc-400 h-5 w-5" />}
                  </div>
                </div>

                {/* Lessons List (Accordion Content) */}
                {expandedModules[module.id] && (
                  <div className="border-t border-zinc-800 p-4 bg-zinc-950/30">
                    <div className="space-y-2 mb-4">
                      {module.lessons?.length === 0 && (
                        <p className="text-sm text-zinc-500 italic px-8 py-2">Nenhuma aula neste módulo.</p>
                      )}
                      
                      {module.lessons?.map((lesson: any) => (
                        <div key={lesson.id}>
                          {editingLessonId === lesson.id ? (
                            <form onSubmit={(e) => handleUpdateLesson(e, lesson.id)} className="bg-zinc-900 border border-indigo-500/30 p-4 rounded-lg space-y-4 ml-8">
                              <div className="space-y-2">
                                <Label className="text-xs text-zinc-400">Título da Aula</Label>
                                <Input 
                                  value={editLessonData.title}
                                  onChange={e => setEditLessonData({...editLessonData, title: e.target.value})}
                                  className="h-8 text-sm bg-zinc-950 border-zinc-800"
                                />
                              </div>
                              <div className="grid grid-cols-3 gap-3">
                                <div className="col-span-2 space-y-2">
                                  <Label className="text-xs text-zinc-400">Link do YouTube</Label>
                                  <Input 
                                    value={editLessonData.youtubeUrl}
                                    onChange={e => setEditLessonData({...editLessonData, youtubeUrl: e.target.value})}
                                    className="h-8 text-sm bg-zinc-950 border-zinc-800"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-xs text-zinc-400">Duração (min)</Label>
                                  <Input 
                                    type="number"
                                    value={editLessonData.duration}
                                    onChange={e => setEditLessonData({...editLessonData, duration: e.target.value})}
                                    className="h-8 text-sm bg-zinc-950 border-zinc-800"
                                  />
                                </div>
                              </div>
                              <div className="flex gap-2 pt-2">
                                <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700 h-8 text-xs">Atualizar</Button>
                                <Button type="button" size="sm" variant="ghost" onClick={() => setEditingLessonId(null)} className="h-8 text-xs text-zinc-400">Cancelar</Button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 p-3 rounded-lg ml-8 group">
                              <PlayCircle className="text-indigo-400 h-5 w-5 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-zinc-200 truncate">{lesson.title}</p>
                                <p className="text-xs text-zinc-500 truncate">{lesson.youtubeUrl}</p>
                              </div>
                              <div className="text-xs text-zinc-500 whitespace-nowrap px-2">
                                {lesson.duration} min
                              </div>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => startEditLesson(lesson)}
                                  className="h-7 w-7 text-zinc-400 hover:text-white"
                                  title="Editar Aula"
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Link href={`/admin/lessons/${lesson.id}/exercises`}>
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    className="h-7 w-7 text-zinc-400 hover:text-indigo-400"
                                    title="Exercícios da Aula"
                                  >
                                    <BookOpen className="h-3 w-3" />
                                  </Button>
                                </Link>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => handleDeleteLesson(lesson.id)}
                                  className="h-7 w-7 text-zinc-400 hover:text-red-400 hover:bg-red-400/10"
                                  title="Excluir Aula"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Add Lesson Form / Button */}
                    <div className="ml-8 mt-4">
                      {addingLessonToModule === module.id ? (
                        <form onSubmit={(e) => handleAddLesson(e, module.id)} className="bg-zinc-900 border border-indigo-500/30 p-4 rounded-lg space-y-4">
                          <div className="space-y-2">
                            <Label className="text-xs text-zinc-400">Título da Aula</Label>
                            <Input 
                              placeholder="Ex: Instalando dependências" 
                              value={newLessonData.title}
                              onChange={e => setNewLessonData({...newLessonData, title: e.target.value})}
                              className="h-8 text-sm bg-zinc-950 border-zinc-800"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            <div className="col-span-2 space-y-2">
                              <Label className="text-xs text-zinc-400">Link do YouTube</Label>
                              <Input 
                                placeholder="https://youtube.com/..." 
                                value={newLessonData.youtubeUrl}
                                onChange={e => setNewLessonData({...newLessonData, youtubeUrl: e.target.value})}
                                className="h-8 text-sm bg-zinc-950 border-zinc-800"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-xs text-zinc-400">Duração (min)</Label>
                              <Input 
                                type="number"
                                placeholder="Ex: 15" 
                                value={newLessonData.duration}
                                onChange={e => setNewLessonData({...newLessonData, duration: e.target.value})}
                                className="h-8 text-sm bg-zinc-950 border-zinc-800"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2 pt-2">
                            <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700 h-8 text-xs">Salvar Aula</Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setAddingLessonToModule(null)} className="h-8 text-xs text-zinc-400">Cancelar</Button>
                          </div>
                        </form>
                      ) : (
                        <Button 
                          onClick={() => setAddingLessonToModule(module.id)} 
                          variant="outline" 
                          size="sm" 
                          className="border-dashed border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500 w-full"
                        >
                          <Plus className="h-4 w-4 mr-2" /> Adicionar Aula
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
