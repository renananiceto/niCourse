"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingModal, type LoadingModalStatus } from "@/components/ui/loading-modal";
import { BrandLogo } from "@/components/brand-logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSending, setForgotSending] = useState(false);
  const [forgotDoneMessage, setForgotDoneMessage] = useState("");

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

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || forgotSending) return;
    setForgotSending(true);
    setForgotDoneMessage("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = await res.json();
      setForgotDoneMessage(
        data.message ||
          "Se este e-mail estiver cadastrado, enviaremos um link seguro para redefinir sua senha."
      );
    } catch {
      setForgotDoneMessage(
        "Se este e-mail estiver cadastrado, enviaremos um link seguro para redefinir sua senha."
      );
    } finally {
      setForgotSending(false);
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

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 backdrop-blur-md px-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-zinc-100 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-indigo-400" />
                <h3 className="text-lg font-bold">Recuperar senha</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setForgotOpen(false);
                  setForgotDoneMessage("");
                }}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {forgotDoneMessage ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200 leading-relaxed">
                  {forgotDoneMessage}
                </div>
                <p className="text-xs text-zinc-400">
                  Verifique também sua caixa de spam. O link é de uso único e expira em 30 minutos.
                </p>
                <Button
                  type="button"
                  onClick={() => {
                    setForgotOpen(false);
                    setForgotDoneMessage("");
                  }}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Voltar ao Login
                </Button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <p className="text-sm text-zinc-400">
                  Digite o e-mail da sua conta e enviaremos um link seguro para você criar uma nova senha.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="forgot-email">E-mail cadastrado</Label>
                  <Input
                    id="forgot-email"
                    type="email"
                    placeholder="nome@exemplo.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="h-11 bg-zinc-950 border-zinc-800 focus-visible:ring-indigo-500"
                    disabled={forgotSending}
                    required
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setForgotOpen(false)}
                    className="border-zinc-700 text-zinc-300"
                    disabled={forgotSending}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={forgotSending}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    {forgotSending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      "Enviar link"
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Card className="w-full max-w-md bg-zinc-900 text-zinc-100 border-zinc-800 shadow-2xl">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto mb-2 flex justify-center">
            <BrandLogo size="lg" showSubtitle />
          </div>
          <CardTitle className="text-xl font-bold tracking-tight">Acesse sua conta</CardTitle>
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
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Senha</Label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotDoneMessage("");
                    setForgotOpen(true);
                  }}
                  className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  Esqueci minha senha
                </button>
              </div>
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
