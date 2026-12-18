"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PlayCircle, CheckCircle, BookOpen } from "lucide-react";

type CourseData = {
  id: string;
  title: string;
  description: string;
  progressPercentage?: number;
  modules: Array<{
    id: string;
    title: string;
    lessons: Array<{
      id: string;
      title: string;
      duration: number;
    }>;
  }>;
};

export default function StudentDashboard() {
  const [courses, setCourses] = useState<CourseData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await fetch("/api/student/courses");
        if (res.ok) {
          const data = await res.json();
          setCourses(data);
        }
      } catch (error) {
        console.error("Failed to load courses", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-1 sm:mb-2">Seus Cursos</h1>
          <p className="text-sm sm:text-base text-zinc-400">Continue de onde parou e acompanhe seu progresso.</p>
        </div>
        <Link href="/student/settings" className="w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto border-zinc-700 text-zinc-300 hover:text-white">
            Configurações
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <Link key={course.id} href={`/student/courses/${course.id}`} className="block">
            <Card className="bg-zinc-900 border-zinc-800 hover:border-indigo-500/50 transition-all shadow-lg group cursor-pointer h-full">
              <CardHeader>
                <CardTitle className="text-xl text-zinc-100 group-hover:text-indigo-400 transition-colors">
                  {course.title}
                </CardTitle>
                <CardDescription className="text-zinc-400 line-clamp-2">
                  {course.description || "Nenhuma descrição informada."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-zinc-400">Progresso</span>
                      <span className="text-indigo-400 font-medium">{course.progressPercentage || 0}%</span>
                    </div>
                    <Progress value={course.progressPercentage || 0} className="h-2 bg-zinc-800 [&>div]:bg-indigo-500" />
                  </div>
                  <div className="flex items-center gap-4 text-sm text-zinc-500 pt-4 border-t border-zinc-800">
                    <div className="flex items-center gap-1">
                      <BookOpen className="w-4 h-4" />
                      <span>{course.modules.length} Módulos</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <PlayCircle className="w-4 h-4" />
                      <span>
                        {course.modules.reduce((acc, mod) => acc + mod.lessons.length, 0)} Aulas
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}

        {courses.length === 0 && (
          <div className="col-span-full py-12 text-center text-zinc-500">
            Nenhum curso disponível no momento.
          </div>
        )}
      </div>
    </div>
  );
}
