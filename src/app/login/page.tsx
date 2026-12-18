"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingModal, type LoadingModalStatus } from "@/components/ui/loading-modal";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [modal, setModal] = useState<{
    open: boolean;
    status: LoadingModalStatus;
    title: string;
    description: string;
    stepText?: string;
  }>({
    open: false,
    status: "loading",
    title: "",
    description: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError("");
    setIsSubmitting(true);
    setModal({
      open: true,
      status: "loading",
      title: "Entrando na plataforma...",
      description: "Estamos validando seu e-mail e senha com segurança.",
      stepText: "Autenticando credenciais",
    });

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Credenciais inválidas.");
        setIsSubmitting(false);
        setModal({
          open: true,
          status: "error",
          title: "Credenciais inválidas",
          description: "Verifique se o e-mail e a senha foram digitados corretamente e tente novamente.",
        });
        return;
      }

      setModal({
        open: true,
        status: "loading",
        title: "Preparando seu acesso...",
        description: "Identificando seu perfil para abrir o painel correto.",
        stepText: "Carregando sessão",
      });

      router.refresh();
      const sessionRes = await fetch("/api/auth/session");
      const session = await sessionRes.json();

      setModal({
        open: true,
        status: "success",
        title: "Acesso autorizado!",
        description:
          session?.user?.role === "ADMIN"
            ? "Redirecionando para o Painel Administrativo..."
            : "Redirecionando para sua Área do Aluno...",
      });

      if (session?.user?.role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/student");
      }
    } catch {
      setError("Erro de conexão ao tentar entrar.");
      setIsSubmitting(false);
      setModal({
        open: true,
        status: "error",
        title: "Erro de conexão",
        description: "Não foi possível comunicar com o servidor. Tente novamente em instantes.",
      });
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-zinc-950 px-4">
      <LoadingModal
        open={modal.open}
        status={modal.status}
        title={modal.title}
        description={modal.description}
        stepText={modal.stepText}
        onClose={() => setModal((prev) => ({ ...prev, open: false }))}
      />

      <Card className="w-full max-w-md bg-zinc-900 text-zinc-100 border-zinc-800 shadow-2xl">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 ring-1 ring-indigo-500/30 text-indigo-400">
            <LockKeyhole className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Login no LMS</CardTitle>
          <CardDescription className="text-zinc-400">
            Digite seu e-mail e senha para acessar a plataforma.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit} className="flex flex-col">
          <CardContent className="space-y-5 pb-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="nome@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 bg-zinc-950 border-zinc-800 focus-visible:ring-indigo-500"
                disabled={isSubmitting}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 bg-zinc-950 border-zinc-800 focus-visible:ring-indigo-500"
                disabled={isSubmitting}
                required
              />
            </div>
            {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
          </CardContent>
          <CardFooter className="border-zinc-800 bg-zinc-900/60 pt-5 pb-5">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                "Entrar"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
