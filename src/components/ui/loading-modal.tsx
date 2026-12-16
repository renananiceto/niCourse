"use client";

import { CheckCircle2, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export type LoadingModalStatus = "loading" | "success" | "error";

interface LoadingModalProps {
  open: boolean;
  status?: LoadingModalStatus;
  title: string;
  description?: string;
  stepText?: string;
  onClose?: () => void;
  closeLabel?: string;
}

export function LoadingModal({
  open,
  status = "loading",
  title,
  description,
  stepText,
  onClose,
  closeLabel = "Tentar novamente",
}: LoadingModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-busy={status === "loading"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 backdrop-blur-md px-4 animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/95 p-7 text-center shadow-2xl shadow-black/60 animate-in zoom-in-95 duration-200">
        {/* Subtle top gradient accent */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
            status === "success"
              ? "via-emerald-500/80"
              : status === "error"
              ? "via-red-500/80"
              : "via-indigo-500/80"
          } to-transparent`}
        />

        {/* Ambient glow */}
        <div
          className={`pointer-events-none absolute -top-20 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full blur-3xl opacity-25 ${
            status === "success"
              ? "bg-emerald-500"
              : status === "error"
              ? "bg-red-500"
              : "bg-indigo-500"
          }`}
        />

        {/* Icon container */}
        <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
          {status === "loading" && (
            <>
              <span className="absolute inset-0 rounded-full border-2 border-indigo-500/20" />
              <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-indigo-500 border-r-indigo-400/60 animate-spin" />
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-400">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            </>
          )}

          {status === "success" && (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-500/40 text-emerald-400 animate-in zoom-in-75 duration-200">
              <CheckCircle2 className="h-8 w-8" />
            </div>
          )}

          {status === "error" && (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15 ring-1 ring-red-500/40 text-red-400 animate-in zoom-in-75 duration-200">
              <AlertCircle className="h-8 w-8" />
            </div>
          )}
        </div>

        {/* Text */}
        <h3 className="relative text-lg font-semibold tracking-tight text-zinc-100">
          {title}
        </h3>

        {description && (
          <p className="relative mt-2 text-sm leading-relaxed text-zinc-400">
            {description}
          </p>
        )}

        {stepText && status === "loading" && (
          <div className="relative mt-4 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/80 px-3 py-1 text-xs text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
            <span>{stepText}</span>
          </div>
        )}

        {/* Loading animated bar */}
        {status === "loading" && (
          <div className="relative mt-6 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-indigo-500 via-violet-400 to-indigo-500 animate-pulse" />
          </div>
        )}

        {/* Error dismiss button */}
        {status === "error" && onClose && (
          <div className="relative mt-6">
            <Button
              type="button"
              onClick={onClose}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700"
            >
              {closeLabel}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
