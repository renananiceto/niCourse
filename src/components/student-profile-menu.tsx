"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { ChevronDown } from "lucide-react";

interface StudentProfileMenuProps {
  name: string;
  points: number;
  level: number;
  levelProgress: number; // 0 to 100
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function AvatarWithRing({
  name,
  level,
  levelProgress,
  size = "md",
}: {
  name: string;
  level: number;
  levelProgress: number;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? 42 : 52;
  const stroke = 3;
  const radius = (dim - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(8, Math.min(100, levelProgress));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: dim, height: dim }}>
      <svg width={dim} height={dim} className="-rotate-90">
        <circle
          cx={dim / 2}
          cy={dim / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-zinc-700/60"
        />
        <circle
          cx={dim / 2}
          cy={dim / 2}
          r={radius}
          fill="none"
          stroke="#5ce1a6"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>

      <div
        className="absolute inset-[4px] rounded-full bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500 flex items-center justify-center text-white font-bold shadow-inner"
        style={{ fontSize: size === "sm" ? "0.75rem" : "0.9rem" }}
      >
        {getInitials(name)}
      </div>

      {/* Level Badge */}
      <span
        title={`Nível ${level}`}
        className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#7c6cf6] text-[10px] font-bold text-white ring-2 ring-[#1a1f36]"
      >
        {level}
      </span>
    </div>
  );
}

export function StudentProfileMenu({
  name,
  points,
  level,
  levelProgress,
}: StudentProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const firstName = name.trim().split(/\s+/)[0] || "Aluno";
  const isLight = mounted && theme === "light";

  return (
    <div ref={menuRef} className="relative">
      {/* Compact Header Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 hover:bg-zinc-800/60 dark:hover:bg-zinc-800/60 transition-colors focus:outline-none"
      >
        <AvatarWithRing
          name={name}
          level={level}
          levelProgress={levelProgress}
          size="sm"
        />
        <div className="hidden sm:flex flex-col items-start text-left leading-tight">
          <span className="text-sm font-bold text-zinc-900 dark:text-white max-w-[130px] truncate">
            {firstName}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {points} pontos
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#1a1f36] text-white border border-[#2a3152] shadow-2xl shadow-black/60 p-5 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Top Profile Summary inside dropdown */}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full flex items-center justify-between gap-3 pb-5 border-b border-white/10 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <AvatarWithRing
                name={name}
                level={level}
                levelProgress={levelProgress}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-base font-bold text-white truncate">{firstName}</p>
                <p className="text-sm text-slate-300 leading-tight">
                  {points} pontos
                </p>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 text-slate-300 rotate-180 shrink-0" />
          </button>

          {/* Menu Sections */}
          <div className="py-5 space-y-5">
            {/* MEU PERFIL */}
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5ce1a6]">
                MEU PERFIL
              </p>
              <div className="flex flex-col space-y-1.5">
                <Link
                  href="/student/profile"
                  onClick={() => setOpen(false)}
                  className="text-sm font-semibold text-white hover:text-[#5ce1a6] transition-colors py-0.5"
                >
                  Visualizar perfil
                </Link>
                <Link
                  href="/student/profile#conquistas"
                  onClick={() => setOpen(false)}
                  className="text-sm font-semibold text-white hover:text-[#5ce1a6] transition-colors py-0.5"
                >
                  Minhas conquistas
                </Link>
              </div>
            </div>

            {/* SEGURANÇA */}
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5ce1a6]">
                SEGURANÇA
              </p>
              <div className="flex flex-col space-y-1.5">
                <Link
                  href="/student/settings"
                  onClick={() => setOpen(false)}
                  className="text-sm font-semibold text-white hover:text-[#5ce1a6] transition-colors py-0.5"
                >
                  Alterar senha
                </Link>
              </div>
            </div>

            {/* PLANO */}
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5ce1a6]">
                PLANO
              </p>
              <div className="flex flex-col space-y-1.5">
                <Link
                  href="/student/profile#plano"
                  onClick={() => setOpen(false)}
                  className="text-sm font-semibold text-white hover:text-[#5ce1a6] transition-colors py-0.5"
                >
                  Meu plano de estudos
                </Link>
              </div>
            </div>

            {/* ALTERAR TEMA */}
            <div className="space-y-2.5 pt-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5ce1a6]">
                ALTERAR TEMA
              </p>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-bold tracking-wide ${
                    !isLight ? "text-white" : "text-slate-400"
                  }`}
                >
                  DARK
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isLight}
                  aria-label="Alternar tema escuro e claro"
                  onClick={() => setTheme(isLight ? "dark" : "light")}
                  className="relative inline-flex h-7 w-14 items-center rounded-full bg-[#6ee7b7] p-1 transition-colors focus:outline-none"
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                      isLight ? "translate-x-7" : "translate-x-0"
                    }`}
                  />
                </button>
                <span
                  className={`text-xs font-bold tracking-wide ${
                    isLight ? "text-white" : "text-slate-400"
                  }`}
                >
                  LIGHT
                </span>
              </div>
            </div>
          </div>

          {/* SAIR Button */}
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full h-11 rounded-xl bg-[#ff0f6e] hover:bg-[#e10a60] active:scale-[0.99] text-white text-sm font-bold uppercase tracking-wider transition-all shadow-lg shadow-[#ff0f6e]/25"
          >
            SAIR
          </button>
        </div>
      )}
    </div>
  );
}
