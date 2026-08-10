import { ReactNode } from "react";
import Link from "next/link";
import { LayoutDashboard, Users, BookOpen, Settings, LogOut, ShieldAlert } from "lucide-react";
import { auth } from "@/auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-800 bg-zinc-950 flex flex-col h-screen sticky top-0">
        <div className="p-6 border-b border-zinc-800 flex items-center gap-2 text-indigo-500">
          <ShieldAlert className="h-6 w-6" />
          <span className="font-bold text-lg">Admin LMS</span>
        </div>
        
        <nav className="flex-1 py-6 px-4 flex flex-col gap-2">
          <Link href="/admin" className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-md transition-colors">
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Link>
          <Link href="/admin/users" className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-md transition-colors">
            <Users className="h-4 w-4" />
            Alunos
          </Link>
          <Link href="/admin/courses" className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-md transition-colors">
            <BookOpen className="h-4 w-4" />
            Cursos
          </Link>
        </nav>

        <div className="p-4 border-t border-zinc-800">
          <div className="flex items-center justify-between px-3 py-2">
            <div className="flex flex-col">
              <span className="text-sm font-medium">{session?.user?.name || "Admin"}</span>
              <span className="text-xs text-zinc-500">Administrator</span>
            </div>
            <Link href="/api/auth/signout" className="text-zinc-500 hover:text-zinc-300">
              <LogOut className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col w-full min-h-screen">
        {children}
      </main>
    </div>
  );
}
