"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, CheckCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingModal } from "@/components/ui/loading-modal";

export default function StudentSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setError("Informe sua senha atual.");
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
    setError("");
    setSuccess(false);

    try {
      const res = await fetch("/api/student/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (!res.ok) {
        const errorMsg = await res.text();
        throw new Error(errorMsg || "Erro ao alterar a senha");
      }

      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <LoadingModal
        open={loading}
        status="loading"
        title="Atualizando sua senha..."
        description="Validando sua senha atual e criptografando a nova senha."
        stepText="Salvando configurações"
      />
      <div className="mb-8">
        <Link 
          href="/student"
          className="inline-flex items-center text-sm text-zinc-400 hover:text-zinc-100 transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Voltar para Cursos
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Configurações da Conta</h1>
        <p className="text-zinc-400">Gerencie sua segurança e senha de acesso.</p>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-400" />
            Alterar Senha
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Recomendamos usar uma senha forte e única para proteger seu progresso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-md mb-6 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 p-4 rounded-md mb-6 flex items-center gap-3">
              <CheckCircle className="h-5 w-5" />
              <p className="text-sm font-medium">Sua senha foi alterada com sucesso! Use a nova senha no próximo login.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-zinc-300">Senha Atual</Label>
              <Input 
                type="password"
                placeholder="Digite sua senha atual" 
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                className="bg-zinc-950 border-zinc-800 text-white"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300">Nova Senha</Label>
              <Input 
                type="password"
                placeholder="Mínimo 8 caracteres" 
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="bg-zinc-950 border-zinc-800 text-white"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label className="text-zinc-300">Confirmar Nova Senha</Label>
              <Input 
                type="password"
                placeholder="Digite a senha novamente" 
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="bg-zinc-950 border-zinc-800 text-white"
              />
            </div>

            <Button 
              type="submit" 
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 mt-2"
            >
              {loading ? "Salvando..." : "Salvar Nova Senha"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
