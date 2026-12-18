"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { BrandLogo } from "@/components/brand-logo";
import { LoadingModal } from "@/components/ui/loading-modal";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Link inválido ou incompleto. Solicite um novo link na tela de login.");
      return;
    }

    if (newPassword.length < 8) {
      setError("A nova senha deve ter no mínimo 8 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("As senhas não conferem.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      if (!res.ok) {
        const msg = await res.text();
        setError(msg || "Link inválido ou expirado.");
        setLoading(false);
        return;
      }

      setSuccess(true);
      setLoading(false);
      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch {
      setError("Erro de conexão ao redefinir a senha.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-zinc-950 px-4 py-8">
      <LoadingModal
        open={loading}
        status="loading"
        title="Redefinindo sua senha..."
        description="Validando o token de segurança e atualizando sua conta."
        stepText="Criptografando nova senha"
      />

      <Card className="w-full max-w-md bg-zinc-900 text-zinc-100 border-zinc-800 shadow-2xl">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto mb-2 flex justify-center">
            <BrandLogo size="lg" showSubtitle />
          </div>
          <CardTitle className="text-xl font-bold tracking-tight">Criar nova senha</CardTitle>
          <CardDescription className="text-zinc-400">
            Digite sua nova senha abaixo (mínimo de 8 caracteres).
          </CardDescription>
        </CardHeader>

        {success ? (
          <CardContent className="pb-6 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className="text-sm text-emerald-300 font-medium">
              Sua senha foi alterada com sucesso! Redirecionando para o login...
            </p>
            <Link href="/login" className="block">
              <Button className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white">
                Ir para o Login
              </Button>
            </Link>
          </CardContent>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col">
            <CardContent className="space-y-5 pb-6">
              {!token && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
                  Link de redefinição ausente ou inválido. Solicite um novo link na tela de login.
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="new-password">Nova Senha</Label>
                <Input
                  id="new-password"
                  type="password"
                  placeholder="Mínimo 8 caracteres"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 bg-zinc-950 border-zinc-800 focus-visible:ring-indigo-500"
                  disabled={loading || !token}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Repita a nova senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-11 bg-zinc-950 border-zinc-800 focus-visible:ring-indigo-500"
                  disabled={loading || !token}
                  required
                />
              </div>

              {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
            </CardContent>

            <CardFooter className="flex flex-col gap-3 border-zinc-800 bg-zinc-900/60 pt-5 pb-5">
              <Button
                type="submit"
                disabled={loading || !token}
                className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar Nova Senha"
                )}
              </Button>
              <Link
                href="/login"
                className="inline-flex items-center text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                Voltar para o Login
              </Link>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-zinc-950">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
