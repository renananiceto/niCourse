import { ReactNode } from "react";
import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { BrandLogo } from "@/components/brand-logo";
import { StudentProfileMenu } from "@/components/student-profile-menu";

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  let points = 0;
  let level = 1;
  let levelProgress = 0;

  if (session?.user?.id) {
    const [completedLessons, passedQuizzes] = await Promise.all([
      db.lessonProgress.count({
        where: { userId: session.user.id, completed: true },
      }),
      db.quizAttempt.count({
        where: { userId: session.user.id, passed: true },
      }),
    ]);

    points = completedLessons * 25 + passedQuizzes * 100;
    level = Math.floor(points / 150) + 1;
    levelProgress = Math.round(((points % 150) / 150) * 100);
  }

  return (
    <div className="flex min-h-screen bg-[#f4f6fb] dark:bg-[#0d1224] text-zinc-900 dark:text-zinc-100 flex-col">
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-[#1e2744] bg-white/90 dark:bg-[#11172b]/90 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between gap-3 mx-auto px-4 max-w-[1400px]">
          <Link href="/student" className="shrink-0">
            <BrandLogo size="sm" />
          </Link>

          <div className="flex items-center gap-4 sm:gap-6">
            {/* Level & EXP Mini Progress (Desktop/Tablet) */}
            <div className="hidden md:flex flex-col gap-1 min-w-[140px]">
              <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
                <span className="text-zinc-700 dark:text-slate-200">LEVEL {level}</span>
                <span className="text-zinc-500 dark:text-slate-400">{points} EXP</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-[#1e2744] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#5ce1a6] transition-all duration-300"
                  style={{ width: `${Math.max(8, levelProgress)}%` }}
                />
              </div>
            </div>

            <StudentProfileMenu
              name={session?.user?.name || "Aluno"}
              points={points}
              level={level}
              levelProgress={levelProgress}
            />
          </div>
        </div>
      </header>
      <main className="flex-1 flex flex-col w-full h-full">
        {children}
      </main>
    </div>
  );
}
