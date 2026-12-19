"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  PlayCircle,
  CheckCircle2,
  Award,
  Sparkles,
  AlertTriangle,
  Trash2,
  ClipboardList,
  Clock,
  Check,
  GraduationCap,
} from "lucide-react";
import { extractYouTubeVideoId } from "@/components/custom-youtube-player";

export interface DashboardCourse {
  id: string;
  title: string;
  description: string | null;
  modulesCount: number;
  lessonsCount: number;
  completedLessonsCount: number;
  progressPercentage: number;
}

export interface ContinueLesson {
  courseId: string;
  courseTitle: string;
  lessonId: string;
  lessonTitle: string;
  youtubeUrl: string;
  duration: number | null;
}

export interface QuizChartPoint {
  label: string;
  score: number;
  passed: boolean;
}

export interface StudentDashboardData {
  userId: string;
  userName: string;
  points: number;
  level: number;
  levelProgress: number;
  pointsToNextLevel: number;
  completedLessons: number;
  totalLessons: number;
  passedQuizzes: number;
  totalQuizAttempts: number;
  averageScore: number;
  courses: DashboardCourse[];
  continueLesson: ContinueLesson | null;
  quizHistory: QuizChartPoint[];
}

type TaskItem = {
  id: string;
  text: string;
  done: boolean;
};

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const WEEKDAYS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];

function formatStopwatch(totalSeconds: number) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => n.toString().padStart(2, "0")).join(":");
}

export function StudentDashboardClient({ data }: { data: StudentDashboardData }) {
  const firstName = data.userName.trim().split(/\s+/)[0] || "Aluno";

  // --- Interactive Study Stopwatch ---
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // --- Interactive Calendar ---
  const today = useMemo(() => new Date(), []);
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prevMonthDays = new Date(calYear, calMonth, 0).getDate();

    const cells: Array<{ day: number; current: boolean; isToday: boolean }> = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      cells.push({ day: prevMonthDays - i, current: false, isToday: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday =
        d === today.getDate() && calMonth === today.getMonth() && calYear === today.getFullYear();
      cells.push({ day: d, current: true, isToday });
    }
    while (cells.length % 7 !== 0) {
      cells.push({
        day: cells.length - (startOffset + daysInMonth) + 1,
        current: false,
        isToday: false,
      });
    }
    return cells;
  }, [calYear, calMonth, today]);

  const changeMonth = (delta: number) => {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
  };

  // --- Interactive Tasks (persisted per student in localStorage) ---
  const storageKey = `nicourse_tasks_${data.userId}`;
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [newTaskText, setNewTaskText] = useState("");
  const [taskFilter, setTaskFilter] = useState<"all" | "active" | "done">("all");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setTasks(JSON.parse(saved));
    } catch {}
  }, [storageKey]);

  const persistTasks = (next: TaskItem[]) => {
    setTasks(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    persistTasks([{ id: `${Date.now()}`, text: trimmed, done: false }, ...tasks]);
    setNewTaskText("");
  };

  const toggleTask = (id: string) => {
    persistTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const deleteTask = (id: string) => {
    persistTasks(tasks.filter((t) => t.id !== id));
  };

  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === "active") return !t.done;
    if (taskFilter === "done") return t.done;
    return true;
  });

  const activeTasksCount = tasks.filter((t) => !t.done).length;
  const doneTasksCount = tasks.filter((t) => t.done).length;

  // --- Estudômetro Semicircle Gauge ---
  const overallPercent =
    data.totalLessons > 0 ? Math.min(100, Math.round((data.completedLessons / data.totalLessons) * 100)) : 0;
  const gaugeRadius = 74;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCircumference - (overallPercent / 100) * gaugeCircumference;

  // --- YouTube Thumbnail for Continue Watching ---
  const continueVideoId = data.continueLesson
    ? extractYouTubeVideoId(data.continueLesson.youtubeUrl)
    : "";
  const continueThumb = continueVideoId
    ? `https://img.youtube.com/vi/${continueVideoId}/hqdefault.jpg`
    : "";

  // --- Performance Chart Points ---
  const chartPoints = useMemo(() => {
    const src =
      data.quizHistory.length >= 2
        ? data.quizHistory
        : data.quizHistory.length === 1
        ? [{ label: "Início", score: 0, passed: false }, data.quizHistory[0]]
        : [
            { label: "Sem dados", score: 0, passed: false },
            { label: "", score: 0, passed: false },
          ];
    const width = 560;
    const height = 140;
    const padX = 24;
    const padY = 18;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const coords = src.map((pt, i) => {
      const x = padX + (src.length === 1 ? usableW / 2 : (i / (src.length - 1)) * usableW);
      const y = padY + usableH - (Math.min(10, Math.max(0, pt.score)) / 10) * usableH;
      return { ...pt, x, y };
    });

    const linePath = coords
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`;

    return { coords, linePath, areaPath, width, height };
  }, [data.quizHistory]);

  return (
    <div className="container mx-auto px-4 py-6 max-w-[1400px]">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* ==================== LEFT MAIN COLUMN ==================== */}
        <div className="xl:col-span-8 space-y-5">
          {/* 1. Welcome Banner (No cartoon avatar — clean mint glow) */}
          <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] px-6 py-7 sm:px-8 sm:py-8 shadow-lg">
            <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-[#5ce1a6]/25 blur-3xl" />
            <div className="pointer-events-none absolute right-10 bottom-0 h-24 w-44 rounded-full bg-indigo-500/15 blur-2xl" />
            <div className="relative z-10">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                Fala, {firstName}!
              </h1>
              <p className="mt-1.5 text-sm sm:text-base text-zinc-600 dark:text-slate-300">
                Seja bem-vindo à plataforma de ensino online da <strong className="text-blue-500">ni</strong>
                <strong className="text-zinc-900 dark:text-white">Course</strong>!
              </p>
            </div>
          </div>

          {/* 2. Four KPI Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 shadow-md">
              <p className="text-xs font-medium text-zinc-500 dark:text-slate-400">Aulas assistidas</p>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white">
                {data.completedLessons}
              </p>
              <Play className="pointer-events-none absolute -bottom-2 -right-2 h-14 w-14 text-[#5ce1a6]/25 stroke-[2]" />
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 shadow-md">
              <p className="text-xs font-medium text-zinc-500 dark:text-slate-400">Exercícios resolvidos</p>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white">
                {data.passedQuizzes}
              </p>
              <Sparkles className="pointer-events-none absolute -bottom-2 -right-2 h-14 w-14 text-[#5ce1a6]/25 stroke-[1.75]" />
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 shadow-md">
              <p className="text-xs font-medium text-zinc-500 dark:text-slate-400">Cursos liberados</p>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white">
                {data.courses.length}
              </p>
              <BookOpen className="pointer-events-none absolute -bottom-2 -right-2 h-14 w-14 text-[#5ce1a6]/25 stroke-[1.75]" />
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 shadow-md">
              <p className="text-xs font-medium text-zinc-500 dark:text-slate-400">Média nos testes</p>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white">
                {data.totalQuizAttempts > 0 ? data.averageScore.toFixed(1) : "0"}
              </p>
              <Award className="pointer-events-none absolute -bottom-2 -right-2 h-14 w-14 text-[#5ce1a6]/25 stroke-[1.75]" />
            </div>
          </div>

          {/* 3. Two Hero Cards: Continue Watching + Quizzes Highlight */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Continue Watching Card */}
            {data.continueLesson ? (
              <Link
                href={`/student/courses/${data.continueLesson.courseId}?lessonId=${data.continueLesson.lessonId}`}
                className="group relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-[#222c4a] bg-[#0f172a] min-h-[210px] flex flex-col justify-between p-5 shadow-lg"
              >
                {continueThumb && (
                  <img
                    src={continueThumb}
                    alt={data.continueLesson.lessonTitle}
                    className="absolute inset-0 h-full w-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-500"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d1224] via-[#0d1224]/55 to-[#0d1224]/25" />

                <div className="relative z-10">
                  <span className="inline-block rounded-md bg-[#5ce1a6] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0d1224]">
                    CONTINUE ASSISTINDO DE ONDE PAROU
                  </span>
                </div>

                <div className="relative z-10 flex items-center justify-center my-2">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 backdrop-blur-md ring-2 ring-white/40 text-white group-hover:scale-110 group-hover:bg-[#5ce1a6] group-hover:text-[#0d1224] transition-all">
                    <Play className="h-6 w-6 ml-0.5 fill-current" />
                  </div>
                </div>

                <div className="relative z-10">
                  <h3 className="text-lg font-bold text-white line-clamp-1">
                    {data.continueLesson.lessonTitle}
                  </h3>
                  <p className="text-xs text-slate-300 line-clamp-1 mt-0.5">
                    {data.continueLesson.courseTitle}
                    {data.continueLesson.duration ? ` • ${data.continueLesson.duration} min` : ""}
                  </p>
                </div>
              </Link>
            ) : (
              <div className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-[#222c4a] bg-white dark:bg-[#151c32] min-h-[210px] flex flex-col items-center justify-center p-6 text-center shadow-lg">
                <PlayCircle className="h-10 w-10 text-[#5ce1a6] mb-3" />
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Nenhuma aula pendente
                </h3>
                <p className="text-xs text-zinc-500 dark:text-slate-400 mt-1">
                  Assim que novos cursos forem liberados, eles aparecerão aqui.
                </p>
              </div>
            )}

            {/* Quizzes / Exercises Status Card */}
            <Link
              href={data.courses[0] ? `/student/courses/${data.courses[0].id}` : "/student"}
              className="group relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-[#222c4a] bg-gradient-to-br from-[#14b8a6]/30 via-[#151c32] to-[#0d1224] min-h-[210px] flex flex-col justify-between p-5 shadow-lg"
            >
              <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-[#5ce1a6]/25 blur-2xl" />
              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 backdrop-blur px-2.5 py-1 text-xs font-bold text-[#5ce1a6]">
                  <GraduationCap className="h-4 w-4" />
                  A+ Exercícios
                </span>
                {data.totalQuizAttempts > 0 && (
                  <span className="text-xs font-semibold text-slate-300">
                    {data.passedQuizzes} aprovado(s)
                  </span>
                )}
              </div>

              <div className="relative z-10 text-center my-3">
                {data.totalQuizAttempts === 0 ? (
                  <>
                    <h3 className="text-xl font-extrabold text-white leading-snug">
                      Você ainda não fez nenhum exercício
                    </h3>
                    <p className="text-xs text-slate-300 mt-1.5">
                      Que tal começar agora mesmo e somar +100 pontos?
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="text-xl font-extrabold text-white leading-snug">
                      Média atual: {data.averageScore.toFixed(1)} / 10
                    </h3>
                    <p className="text-xs text-slate-300 mt-1.5">
                      Continue praticando nos exercícios das aulas para subir de nível!
                    </p>
                  </>
                )}
              </div>

              <div className="relative z-10 flex justify-center">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5ce1a6] group-hover:underline">
                  Acessar aulas e exercícios →
                </span>
              </div>
            </Link>
          </div>

          {/* 4. Meus Cursos (All Assigned Courses) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#5ce1a6]" />
                Meus Cursos
              </h2>
              <span className="text-xs text-zinc-500 dark:text-slate-400">
                {data.courses.length} curso(s) disponível(is)
              </span>
            </div>

            {data.courses.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-8 text-center text-sm text-zinc-500 dark:text-slate-400">
                Nenhum curso liberado para sua conta no momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.courses.map((course) => (
                  <Link
                    key={course.id}
                    href={`/student/courses/${course.id}`}
                    className="group rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] hover:border-[#5ce1a6]/60 p-5 transition-all shadow-md flex flex-col justify-between gap-4"
                  >
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white group-hover:text-[#5ce1a6] transition-colors line-clamp-1">
                        {course.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-zinc-500 dark:text-slate-400 line-clamp-2 mt-1">
                        {course.description || "Acesse para assistir às aulas e responder aos exercícios."}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-500 dark:text-slate-400">Progresso</span>
                        <span className="font-bold text-emerald-600 dark:text-[#5ce1a6]">
                          {course.progressPercentage}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-[#0d1224] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#5ce1a6] transition-all duration-300"
                          style={{ width: `${course.progressPercentage}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-slate-400 pt-1">
                        <span>{course.modulesCount} módulos</span>
                        <span>
                          {course.completedLessonsCount}/{course.lessonsCount} aulas
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 5. Cronômetro (Vibrant Purple Study Timer) */}
          <div className="rounded-2xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#9333ea] p-5 sm:p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-purple-100 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Cronômetro
              </p>
              <p className="mt-1 text-3xl sm:text-4xl font-extrabold font-mono tracking-wider tabular-nums">
                {formatStopwatch(timerSeconds)}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                aria-label={timerRunning ? "Pausar cronômetro" : "Iniciar cronômetro"}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#6d28d9] hover:bg-purple-50 shadow-md transition-transform active:scale-95"
              >
                {timerRunning ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="h-5 w-5 ml-0.5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(0);
                }}
                aria-label="Zerar cronômetro"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* 6. EXP / Level Progress Bar Card */}
          <div className="rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 sm:p-6 shadow-md">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#7c3aed] text-white shadow-lg ring-2 ring-[#5ce1a6]/40">
                  <span className="text-[9px] font-bold uppercase tracking-wider opacity-85">LEVEL</span>
                  <span className="text-xl font-extrabold leading-none">{data.level}</span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white">
                    +{data.pointsToNextLevel} EXP
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">
                    Para alcançar o próximo nível
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white">
                  {data.points}
                </p>
                <p className="text-xs text-zinc-500 dark:text-slate-400">Pontos acumulados</p>
              </div>
            </div>

            <div className="mt-4 h-2 w-full rounded-full bg-zinc-200 dark:bg-[#0d1224] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#5ce1a6] transition-all duration-500"
                style={{ width: `${Math.max(5, data.levelProgress)}%` }}
              />
            </div>
          </div>

          {/* 7. Desempenho nos Exercícios (Area Chart) */}
          <div className="rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 sm:p-6 shadow-md">
            <div className="mb-4">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                Desempenho nos Exercícios
              </h3>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Acompanhe a evolução das suas notas (0 a 10)
              </p>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartPoints.width} ${chartPoints.height}`}
                className="w-full h-36 min-w-[320px]"
              >
                <defs>
                  <linearGradient id="mintAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5ce1a6" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#5ce1a6" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                  const y = 18 + frac * (chartPoints.height - 36);
                  return (
                    <line
                      key={idx}
                      x1="24"
                      x2={chartPoints.width - 24}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.08"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                <path d={chartPoints.areaPath} fill="url(#mintAreaGrad)" />
                <path
                  d={chartPoints.linePath}
                  fill="none"
                  stroke="#5ce1a6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {data.quizHistory.length > 0 &&
                  chartPoints.coords.map((pt, i) => (
                    <g key={i}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="4"
                        fill="#0d1224"
                        stroke="#5ce1a6"
                        strokeWidth="2.5"
                      />
                    </g>
                  ))}
              </svg>
            </div>

            {data.quizHistory.length === 0 && (
              <p className="text-center text-xs text-zinc-500 dark:text-slate-400 mt-1">
                Conclua seu primeiro exercício para visualizar sua curva de evolução aqui.
              </p>
            )}
          </div>
        </div>

        {/* ==================== RIGHT SIDEBAR COLUMN ==================== */}
        <div className="xl:col-span-4 space-y-5">
          {/* 1. Calendário */}
          <div className="rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 shadow-md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">Calendário</h3>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  {MONTH_NAMES[calMonth]} de {calYear}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Mês anterior"
                  className="p-1.5 rounded-lg text-zinc-500 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-[#1e2744]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Próximo mês"
                  className="p-1.5 rounded-lg text-zinc-500 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-[#1e2744]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {WEEKDAYS.map((d) => (
                <span key={d} className="text-[10px] font-bold text-zinc-400 dark:text-slate-500">
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {calendarDays.map((cell, idx) => (
                <div
                  key={idx}
                  className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                    cell.isToday
                      ? "bg-[#5ce1a6] text-[#0d1224] font-extrabold shadow-md shadow-[#5ce1a6]/30"
                      : cell.current
                      ? "text-zinc-800 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-[#1e2744]"
                      : "text-zinc-300 dark:text-slate-600"
                  }`}
                >
                  {cell.day}
                </div>
              ))}
            </div>
          </div>

          {/* 2. Estudômetro */}
          <div className="rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 shadow-md">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">Estudômetro</h3>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Seu progresso geral de estudos
                </p>
              </div>
              <span className="rounded-lg border border-zinc-200 dark:border-[#222c4a] bg-zinc-50 dark:bg-[#0d1224] px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-slate-300">
                {MONTH_NAMES[today.getMonth()]}
              </span>
            </div>

            {/* Semicircular Gauge */}
            <div className="relative flex flex-col items-center justify-center my-4">
              <svg width="190" height="108" viewBox="0 0 190 108">
                <path
                  d="M 21 95 A 74 74 0 0 1 169 95"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  strokeLinecap="round"
                  className="text-zinc-200 dark:text-[#1e2744]"
                />
                <path
                  d="M 21 95 A 74 74 0 0 1 169 95"
                  fill="none"
                  stroke="#5ce1a6"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCircumference}
                  strokeDashoffset={gaugeOffset}
                />
              </svg>
              <div className="absolute bottom-2 text-center">
                <p className="text-2xl font-extrabold text-zinc-900 dark:text-white tabular-nums">
                  {String(data.completedLessons).padStart(2, "0")}/
                  {String(data.totalLessons).padStart(2, "0")}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400">
                  {overallPercent}% concluído
                </p>
              </div>
            </div>

            {/* Breakdown rows */}
            <div className="space-y-3 pt-3 border-t border-zinc-200 dark:border-[#222c4a]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#0d1224] text-[#5ce1a6]">
                    <PlayCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-zinc-400 dark:text-slate-500">Progresso</p>
                    <p className="text-xs font-semibold text-zinc-800 dark:text-slate-200">
                      Aulas assistidas
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-zinc-900 dark:text-white">
                  {data.completedLessons}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#0d1224] text-[#5ce1a6]">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-zinc-400 dark:text-slate-500">Testes</p>
                    <p className="text-xs font-semibold text-zinc-800 dark:text-slate-200">
                      Exercícios resolvidos
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-zinc-900 dark:text-white">
                  {data.passedQuizzes}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#0d1224] text-[#5ce1a6]">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-zinc-400 dark:text-slate-500">Acesso</p>
                    <p className="text-xs font-semibold text-zinc-800 dark:text-slate-200">
                      Cursos ativos
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-zinc-900 dark:text-white">
                  {data.courses.length}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Tarefas (Interactive To-Do List with Magenta Button) */}
          <div className="rounded-2xl bg-white dark:bg-[#151c32] border border-zinc-200 dark:border-[#222c4a] p-5 shadow-md flex flex-col">
            <form onSubmit={handleAddTask} className="flex items-center gap-2 mb-5">
              <input
                type="text"
                placeholder="Criar nova tarefa..."
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                className="flex-1 min-w-0 h-10 rounded-xl bg-zinc-100 dark:bg-[#0d1224] border border-zinc-200 dark:border-[#222c4a] px-3 text-xs sm:text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#ff0f6e]"
              />
              <button
                type="submit"
                className="h-10 px-3.5 rounded-xl bg-[#ff0f6e] hover:bg-[#e10a60] text-white text-[11px] font-extrabold uppercase tracking-wider shrink-0 transition-colors shadow-md shadow-[#ff0f6e]/25"
              >
                ADICIONAR
              </button>
            </form>

            {filteredTasks.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <AlertTriangle className="h-8 w-8 text-[#5ce1a6] mx-auto opacity-80" />
                <p className="text-sm font-bold text-zinc-800 dark:text-slate-200">
                  Nenhuma tarefa encontrada
                </p>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Crie uma nova tarefa de estudo no campo acima!
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1 mb-4">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 dark:bg-[#0d1224] border border-zinc-200 dark:border-[#222c4a] px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          task.done
                            ? "bg-[#5ce1a6] border-[#5ce1a6] text-[#0d1224]"
                            : "border-zinc-400 dark:border-slate-600"
                        }`}
                      >
                        {task.done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span
                        className={`text-xs sm:text-sm truncate ${
                          task.done
                            ? "line-through text-zinc-400 dark:text-slate-500"
                            : "text-zinc-800 dark:text-slate-200"
                        }`}
                      >
                        {task.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      aria-label="Excluir tarefa"
                      className="text-zinc-400 hover:text-red-400 p-1 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Filter Footer Tabs */}
            <div className="grid grid-cols-3 gap-2 pt-4 mt-auto border-t border-zinc-200 dark:border-[#222c4a]">
              <button
                type="button"
                onClick={() => setTaskFilter("all")}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-bold uppercase transition-colors ${
                  taskFilter === "all"
                    ? "bg-zinc-100 dark:bg-[#0d1224] text-emerald-600 dark:text-[#5ce1a6]"
                    : "text-zinc-500 dark:text-slate-400 hover:text-zinc-800 dark:hover:text-white"
                }`}
              >
                <span className="relative">
                  <ClipboardList className="h-4 w-4" />
                  <span className="absolute -top-1.5 -right-2.5 rounded-full bg-[#5ce1a6] text-[#0d1224] px-1 text-[9px] font-extrabold">
                    {tasks.length}
                  </span>
                </span>
                TODAS
              </button>

              <button
                type="button"
                onClick={() => setTaskFilter("active")}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-bold uppercase transition-colors ${
                  taskFilter === "active"
                    ? "bg-zinc-100 dark:bg-[#0d1224] text-emerald-600 dark:text-[#5ce1a6]"
                    : "text-zinc-500 dark:text-slate-400 hover:text-zinc-800 dark:hover:text-white"
                }`}
              >
                <span className="relative">
                  <Clock className="h-4 w-4" />
                  <span className="absolute -top-1.5 -right-2.5 rounded-full bg-zinc-300 dark:bg-slate-600 text-zinc-900 dark:text-white px-1 text-[9px] font-extrabold">
                    {activeTasksCount}
                  </span>
                </span>
                ATIVAS
              </button>

              <button
                type="button"
                onClick={() => setTaskFilter("done")}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-bold uppercase transition-colors ${
                  taskFilter === "done"
                    ? "bg-zinc-100 dark:bg-[#0d1224] text-emerald-600 dark:text-[#5ce1a6]"
                    : "text-zinc-500 dark:text-slate-400 hover:text-zinc-800 dark:hover:text-white"
                }`}
              >
                <span className="relative">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="absolute -top-1.5 -right-2.5 rounded-full bg-zinc-300 dark:bg-slate-600 text-zinc-900 dark:text-white px-1 text-[9px] font-extrabold">
                    {doneTasksCount}
                  </span>
                </span>
                CONCLUÍDAS
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
