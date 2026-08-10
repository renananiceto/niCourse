"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, PlayCircle, CheckCircle, Circle, ChevronDown, ChevronUp, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StudentQuiz } from "@/components/student-quiz";

export default function StudentCoursePlayer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  
  const [course, setCourse] = useState<any>(null);
  const [progress, setProgress] = useState<Record<string, boolean>>({});
  const [quizAttempts, setQuizAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // UI State
  const [activeLesson, setActiveLesson] = useState<any>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [marking, setMarking] = useState(false);

  const [showQuizOverlay, setShowQuizOverlay] = useState(false);

  useEffect(() => {
    fetchCourseData();
  }, [id]);

  // When changing active lesson, always hide quiz overlay
  useEffect(() => {
    setShowQuizOverlay(false);
  }, [activeLesson]);

  const fetchCourseData = async () => {
    try {
      const res = await fetch(`/api/student/courses/${id}?t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        setCourse(data.course);
        setProgress(data.progress);
        setQuizAttempts(data.quizAttempts || []);
        
        // Find first lesson to play if none selected
        if (data.course.modules?.length > 0 && data.course.modules[0].lessons?.length > 0) {
          setActiveLesson(data.course.modules[0].lessons[0]);
          // Expand first module
          setExpandedModules({ [data.course.modules[0].id]: true });
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => ({
      ...prev,
      [moduleId]: !prev[moduleId]
    }));
  };

  const handleToggleComplete = async () => {
    if (!activeLesson) return;
    
    const currentlyCompleted = progress[activeLesson.id] || false;
    const newStatus = !currentlyCompleted;
    
    // If completing and there is a quiz, validate
    if (newStatus && activeLesson.quiz) {
      const attempt = quizAttempts.find(a => a.quizId === activeLesson.quiz.id);
      if (!attempt || !attempt.passed) {
        toast.error("Você precisa ser aprovado no exercício para concluir esta aula.");
        setShowQuizOverlay(true);
        return;
      }
    }

    setMarking(true);
    try {
      const res = await fetch("/api/student/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: activeLesson.id, isCompleted: newStatus }),
      });
      
      if (res.ok) {
        setProgress(prev => ({
          ...prev,
          [activeLesson.id]: newStatus
        }));
        if (newStatus) {
          toast.success("Aula concluída!");
        }
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro ao salvar progresso.");
    } finally {
      setMarking(false);
    }
  };

  const navigateLesson = (direction: 'prev' | 'next') => {
    if (!course || !activeLesson) return;
    
    if (direction === 'next' && activeLesson.quiz) {
      const attempt = quizAttempts.find(a => a.quizId === activeLesson.quiz.id);
      if (!attempt || !attempt.passed) {
        toast.warning("Você precisa ser aprovado no exercício para avançar para a próxima aula.");
        setShowQuizOverlay(true);
        return;
      }
    }

    // Flatten all lessons into a single array with module info
    const allLessons: any[] = [];
    course.modules.forEach((m: any) => {
      m.lessons.forEach((l: any) => {
        allLessons.push({ ...l, moduleId: m.id });
      });
    });
    
    const currentIndex = allLessons.findIndex(l => l.id === activeLesson.id);
    if (currentIndex === -1) return;
    
    let targetIndex = currentIndex;
    if (direction === 'prev' && currentIndex > 0) targetIndex = currentIndex - 1;
    if (direction === 'next' && currentIndex < allLessons.length - 1) targetIndex = currentIndex + 1;
    
    if (targetIndex !== currentIndex) {
      const newLesson = allLessons[targetIndex];
      setActiveLesson(newLesson);
      // Auto expand the module of the new lesson
      setExpandedModules(prev => ({ ...prev, [newLesson.moduleId]: true }));
    }
  };

  // Helper to convert standard youtube urls to embed urls
  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    let videoId = "";
    try {
      // Handle youtu.be/ID
      if (url.includes("youtu.be/")) {
        videoId = url.split("youtu.be/")[1]?.split("?")[0];
      } 
      // Handle youtube.com/watch?v=ID
      else if (url.includes("watch?v=")) {
        videoId = new URL(url).searchParams.get("v") || "";
      } 
      // Handle youtube.com/embed/ID (already correct, but clean it)
      else if (url.includes("embed/")) {
        return url;
      }
      
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&playsinline=1`;
      }
      return url; // fallback
    } catch (e) {
      return url;
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-zinc-950 h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (!course) {
    return <div className="p-8 text-center text-red-500">Curso não encontrado.</div>;
  }

  return (
    <div className="flex flex-col md:flex-row h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      
      {/* Left Column: Video Player */}
      <div className="flex-1 flex flex-col h-full overflow-y-auto border-r border-zinc-800">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between sticky top-0 bg-zinc-950/80 backdrop-blur z-10">
          <Link href="/student" className="inline-flex items-center text-sm font-medium text-zinc-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para Cursos
          </Link>
          <h1 className="text-lg font-semibold truncate ml-4">{course.title}</h1>
        </div>
        
        <div className="flex-1 flex flex-col p-4 md:p-8 max-w-5xl mx-auto w-full">
          {activeLesson ? (
            <>
              {/* Video or Quiz Container */}
              {showQuizOverlay && activeLesson.quiz ? (
                <div className="w-full bg-zinc-950 rounded-xl overflow-y-auto shadow-2xl ring-1 ring-zinc-800 mb-6 p-6 md:p-8" style={{ maxHeight: '70vh' }}>
                  <div className="flex justify-between items-center mb-6 pb-6 border-b border-zinc-800">
                    <h2 className="text-xl font-bold">Exercício de Fixação</h2>
                    <Button variant="outline" onClick={() => setShowQuizOverlay(false)}>
                      <ArrowLeft className="h-4 w-4 mr-2" /> Voltar ao Vídeo
                    </Button>
                  </div>
                  <StudentQuiz 
                    quiz={activeLesson.quiz} 
                    previousAttempt={quizAttempts.find(a => a.quizId === activeLesson.quiz.id)}
                    onAttemptSaved={(attempt) => {
                      setQuizAttempts(prev => {
                        const existing = prev.find(p => p.quizId === attempt.quizId);
                        if (existing) {
                          return prev.map(p => p.quizId === attempt.quizId ? attempt : p);
                        }
                        return [...prev, attempt];
                      });
                    }}
                  />
                </div>
              ) : (
                <div className="w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-zinc-800 mb-6 relative group">
                  {/* Perimeter overlays to block all external YouTube links (Title, Share, Watch on YT) */}
                  <div className="absolute top-0 left-0 w-full h-32 bg-transparent z-10" />
                  <div className="absolute bottom-0 left-0 w-full h-32 bg-transparent z-10" />
                  <div className="absolute top-0 left-0 w-32 h-full bg-transparent z-10" />
                  <div className="absolute top-0 right-0 w-32 h-full bg-transparent z-10" />

                  <iframe 
                    src={getEmbedUrl(activeLesson.youtubeUrl)} 
                    title={activeLesson.title}
                    className="w-full h-full pointer-events-auto"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowFullScreen
                  ></iframe>
                </div>
              )}
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                  <h2 className="text-2xl font-bold mb-1">{activeLesson.title}</h2>
                  <div className="flex flex-col gap-2 mt-2">
                    <p className="text-zinc-400 text-sm flex items-center gap-2">
                      <PlayCircle className="h-4 w-4" /> {activeLesson.duration} minutos
                    </p>
                    {activeLesson.quiz && !showQuizOverlay && (
                      <Button 
                        onClick={() => setShowQuizOverlay(true)}
                        className="bg-indigo-600 hover:bg-indigo-700 w-max"
                        size="sm"
                      >
                        Resolver Exercício
                      </Button>
                    )}
                  </div>
                </div>
                
                <Button 
                  onClick={handleToggleComplete}
                  disabled={marking}
                  variant={progress[activeLesson.id] ? "outline" : "default"}
                  className={`rounded-full px-6 transition-all ${
                    progress[activeLesson.id] 
                      ? "border-green-500/50 text-green-400 hover:bg-green-500/10 hover:text-green-300" 
                      : "bg-indigo-600 hover:bg-indigo-700 text-white"
                  }`}
                >
                  {progress[activeLesson.id] ? (
                    <><CheckCircle className="h-4 w-4 mr-2" /> Concluída</>
                  ) : (
                    <><Circle className="h-4 w-4 mr-2" /> Marcar como Concluída</>
                  )}
                </Button>
              </div>
              
              {/* Navigation Controls */}
              <div className="flex justify-between items-center pt-6 border-t border-zinc-800">
                <Button variant="ghost" onClick={() => navigateLesson('prev')} className="text-zinc-400 hover:text-white">
                  &larr; Aula Anterior
                </Button>
                <Button variant="ghost" onClick={() => navigateLesson('next')} className="text-zinc-400 hover:text-white">
                  Próxima Aula &rarr;
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-zinc-500 flex-col gap-4">
              <PlayCircle className="h-16 w-16 opacity-20" />
              <p>Selecione uma aula no currículo para começar.</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Right Column: Curriculum Sidebar */}
      <div className="w-full md:w-80 lg:w-96 bg-zinc-900 h-full flex flex-col shadow-[-10px_0_30px_rgba(0,0,0,0.5)] z-20">
        <div className="p-6 border-b border-zinc-800 shrink-0">
          <h2 className="text-lg font-bold">Conteúdo do Curso</h2>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {course.modules?.map((module: any, index: number) => {
            const isExpanded = expandedModules[module.id];
            
            return (
              <div key={module.id} className="border-b border-zinc-800">
                <button 
                  onClick={() => toggleModule(module.id)}
                  className="w-full flex items-center justify-between p-4 bg-zinc-900 hover:bg-zinc-800 transition-colors text-left"
                >
                  <div className="flex-1 pr-4">
                    <p className="text-xs font-semibold text-indigo-400 mb-1">MÓDULO {index + 1}</p>
                    <h3 className="text-sm font-bold text-zinc-200 leading-snug">{module.title}</h3>
                  </div>
                  {isExpanded ? <ChevronUp className="h-5 w-5 text-zinc-500 shrink-0" /> : <ChevronDown className="h-5 w-5 text-zinc-500 shrink-0" />}
                </button>
                
                {isExpanded && (
                  <div className="bg-zinc-950 flex flex-col">
                    {module.lessons?.length === 0 && (
                      <div className="p-4 text-xs text-zinc-500">Nenhuma aula neste módulo.</div>
                    )}
                    
                    {module.lessons?.map((lesson: any) => {
                      const isActiveVideo = activeLesson?.id === lesson.id && !showQuizOverlay;
                      const isActiveQuiz = activeLesson?.id === lesson.id && showQuizOverlay;
                      const isCompleted = progress[lesson.id];
                      
                      return (
                        <div key={lesson.id} className="border-b border-zinc-800/30 last:border-0">
                          <button
                            onClick={() => {
                              setActiveLesson(lesson);
                              setShowQuizOverlay(false);
                            }}
                            className={`w-full flex items-start gap-3 p-4 text-left transition-colors ${
                              isActiveVideo ? 'bg-indigo-950/30 border-l-2 border-indigo-500' : 'hover:bg-zinc-900 border-l-2 border-transparent'
                            }`}
                          >
                            <div className="shrink-0 mt-0.5">
                              {isCompleted ? (
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              ) : isActiveVideo ? (
                                <PlayCircle className="h-4 w-4 text-indigo-500" />
                              ) : (
                                <Circle className="h-4 w-4 text-zinc-600" />
                              )}
                            </div>
                            <div>
                              <p className={`text-sm ${isActiveVideo ? 'text-indigo-300 font-medium' : 'text-zinc-300'}`}>
                                {lesson.title}
                              </p>
                              <p className="text-xs text-zinc-500 mt-1">{lesson.duration} min</p>
                            </div>
                          </button>

                          {lesson.quiz && (
                            <button
                              onClick={() => {
                                setActiveLesson(lesson);
                                setShowQuizOverlay(true);
                              }}
                              className={`w-full flex items-center gap-3 px-4 py-3 pl-8 text-left transition-colors ${
                                isActiveQuiz ? 'bg-indigo-950/30 border-l-2 border-indigo-500' : 'hover:bg-zinc-900 border-l-2 border-transparent'
                              }`}
                            >
                              <div className="shrink-0">
                                <FileText className={`h-4 w-4 ${isActiveQuiz ? 'text-indigo-400' : 'text-zinc-500'}`} />
                              </div>
                              <p className={`text-sm ${isActiveQuiz ? 'text-indigo-300 font-medium' : 'text-zinc-400'}`}>
                                {lesson.quiz.title || "Exercícios de Fixação"}
                              </p>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      
    </div>
  );
}
