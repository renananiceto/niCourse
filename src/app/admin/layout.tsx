import { ReactNode } from "react";
import { auth } from "@/auth";
import { AdminSidebar } from "@/components/admin-sidebar";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-zinc-950 text-zinc-100">
      <AdminSidebar userName={session?.user?.name || "Admin"} />
      <main className="flex-1 flex flex-col w-full min-w-0 min-h-[calc(100dvh-3.5rem)] md:min-h-screen">
        {children}
      </main>
    </div>
  );
}
