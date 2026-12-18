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
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex-col">
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-950/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between gap-2 mx-auto px-4">
          <Link href="/student" className="shrink-0">
            <BrandLogo size="sm" />
          </Link>

          <StudentProfileMenu
            name={session?.user?.name || "Aluno"}
            points={points}
            level={level}
            levelProgress={levelProgress}
          />
        </div>
      </header>
      <main className="flex-1 flex flex-col w-full h-full">
        {children}
      </main>
    </div>
  );
}
