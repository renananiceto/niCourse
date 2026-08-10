import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BlockedPage() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-zinc-950 px-4">
      <div className="text-center space-y-6 max-w-md">
        <div className="flex justify-center text-red-500">
          <ShieldAlert className="h-16 w-16" />
        </div>
        <h1 className="text-3xl font-bold text-white">Acesso Bloqueado</h1>
        <p className="text-zinc-400">
          Sua assinatura expirou ou sua conta foi bloqueada pelo administrador. Entre em contato com o suporte para regularizar seu acesso.
        </p>
        <Link 
          href="/api/auth/signout" 
          className="inline-flex h-10 items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700 transition-colors"
        >
          Voltar para Login
        </Link>
      </div>
    </div>
  );
}
