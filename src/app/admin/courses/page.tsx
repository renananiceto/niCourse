import Link from "next/link";
import { PlusCircle, Pencil, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";

import { DeleteCourseButton } from "@/components/delete-course-button";

export default async function AdminCoursesPage() {
  const courses = await db.course.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { modules: true },
      },
    },
  });

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-100">Cursos</h1>
          <p className="text-zinc-400 mt-1">Gerencie os cursos e módulos da plataforma.</p>
        </div>
        <Link 
          href="/admin/courses/new"
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
        >
          <PlusCircle className="h-5 w-5" />
          Novo Curso
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.length === 0 && (
          <div className="col-span-full text-center py-12 text-zinc-500 border border-dashed border-zinc-800 rounded-lg">
            Nenhum curso cadastrado ainda.
          </div>
        )}
        
        {courses.map((course) => (
          <div key={course.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-700 transition-all flex flex-col">
            <div className="p-6 flex-1">
              <h3 className="text-xl font-semibold text-zinc-100 mb-2 line-clamp-1">{course.title}</h3>
              <p className="text-zinc-400 text-sm line-clamp-2 mb-4">
                {course.description || "Sem descrição"}
              </p>
              <div className="inline-flex items-center rounded-full border border-zinc-800 px-2.5 py-0.5 text-xs font-semibold text-zinc-300">
                {course._count.modules} Módulos
              </div>
            </div>
            <div className="bg-zinc-950/50 p-4 border-t border-zinc-800 flex justify-end gap-2">
              <DeleteCourseButton courseId={course.id} courseTitle={course.title} />
              <Link 
                href={`/admin/courses/${course.id}`}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-zinc-800 bg-transparent hover:bg-zinc-800 hover:text-zinc-100 h-9 px-4 py-2"
              >
                <Pencil className="h-4 w-4 mr-2" />
                Editar Conteúdo
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
