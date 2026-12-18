"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutDashboard, Users, BookOpen, Building2, LogOut, ShieldAlert, Menu, X } from "lucide-react";

export function AdminSidebar({ userName }: { userName: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = (
    <>
      <Link
        href="/admin"
        onClick={() => setMobileOpen(false)}
        className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-md transition-colors"
      >
        <LayoutDashboard className="h-4 w-4" />
        Dashboard
      </Link>
      <Link
        href="/admin/users"
        onClick={() => setMobileOpen(false)}
        className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-md transition-colors"
      >
        <Users className="h-4 w-4" />
        Alunos
      </Link>
      <Link
        href="/admin/companies"
        onClick={() => setMobileOpen(false)}
        className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-md transition-colors"
      >
        <Building2 className="h-4 w-4" />
        Empresas
      </Link>
      <Link
        href="/admin/courses"
        onClick={() => setMobileOpen(false)}
        className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-md transition-colors"
      >
        <BookOpen className="h-4 w-4" />
        Cursos
      </Link>
    </>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b border-zinc-800 bg-zinc-950/90 backdrop-blur px-4">
        <Link href="/admin" className="flex items-center gap-2 text-indigo-500">
          <ShieldAlert className="h-5 w-5" />
          <span className="font-bold text-base">Admin LMS</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Abrir menu"
          className="p-2 rounded-md text-zinc-300 hover:bg-zinc-900"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 top-14 z-30 bg-zinc-950/95 backdrop-blur-sm flex flex-col justify-between p-4 border-t border-zinc-800">
          <nav className="flex flex-col gap-2">{navLinks}</nav>
          <div className="pt-4 border-t border-zinc-800 flex items-center justify-between px-3 py-2">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-zinc-100">{userName}</span>
              <span className="text-xs text-zinc-500">Administrator</span>
            </div>
            <Link href="/api/auth/signout" className="text-zinc-400 hover:text-white flex items-center gap-1.5 text-sm">
              <LogOut className="h-4 w-4" />
              Sair
            </Link>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 border-r border-zinc-800 bg-zinc-950 flex-col h-screen sticky top-0">
        <div className="p-6 border-b border-zinc-800 flex items-center gap-2 text-indigo-500">
          <ShieldAlert className="h-6 w-6" />
          <span className="font-bold text-lg">Admin LMS</span>
        </div>

        <nav className="flex-1 py-6 px-4 flex flex-col gap-2">{navLinks}</nav>

        <div className="p-4 border-t border-zinc-800">
          <div className="flex items-center justify-between px-3 py-2">
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium truncate">{userName}</span>
              <span className="text-xs text-zinc-500">Administrator</span>
            </div>
            <Link href="/api/auth/signout" className="text-zinc-500 hover:text-zinc-300 shrink-0" title="Sair">
              <LogOut className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
