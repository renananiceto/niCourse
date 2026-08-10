import { ReactNode } from "react";
import Link from "next/link";
import { BookOpen, LogOut, User as UserIcon } from "lucide-react";
import { auth } from "@/auth";

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100 flex-col">
      <header className="sticky top-0 z-40 w-full border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-xl supports-[backdrop-filter]:bg-zinc-950/60">
        <div className="container flex h-16 items-center justify-between mx-auto px-4">
          <div className="flex items-center gap-2 font-bold text-lg text-indigo-400">
            <BookOpen className="h-6 w-6" />
            <span>LMS Platform</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-zinc-400">
              <UserIcon className="h-4 w-4" />
              <span>{session?.user?.name || "Aluno"}</span>
            </div>
            <Link 
              href="/api/auth/signout" 
              className="text-sm text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sair</span>
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1 flex flex-col w-full h-full">
        {children}
      </main>
    </div>
  );
}
