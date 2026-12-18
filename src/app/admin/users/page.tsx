"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";

type User = {
  id: string;
  name: string;
  email: string;
  status: "ACTIVE" | "BLOCKED";
  planExpiresAt: string | null;
  companyId: string | null;
  company: { id: string; name: string } | null;
  _count: {
    lessonProgress: number;
  };
};

type Company = {
  id: string;
  name: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyFilter, setCompanyFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
    fetch("/api/admin/companies")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setCompanies(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const fetchUsers = async () => {
    try {
      setError(null);
      const res = await fetch("/api/admin/users");
      if (!res.ok) {
        throw new Error("Falha ao buscar alunos");
      }
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error(error);
      setError("Ocorreu um erro ao carregar os dados.");
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (id: string, currentStatus: "ACTIVE" | "BLOCKED") => {
    const newStatus = currentStatus === "ACTIVE" ? "BLOCKED" : "ACTIVE";
    setUpdatingStatus(true);
    try {
      await fetch(`/api/admin/users/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      await fetchUsers();
    } catch (error) {
      console.error(error);
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="p-4 sm:p-8">
      <LoadingModal
        open={updatingStatus}
        status="loading"
        title="Atualizando status do aluno..."
        description="Aplicando a alteração de acesso no sistema."
        stepText="Salvando alterações"
      />
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle>Gestão de Alunos</CardTitle>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="h-9 rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Todas as empresas</option>
              <option value="NONE">Sem empresa (Geral)</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Link href="/admin/users/new" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700">
                Novo Aluno
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-zinc-500">Carregando...</div>
          ) : error ? (
            <div className="text-red-500">{error}</div>
          ) : (
            <div className="w-full overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800 hover:bg-zinc-900/50">
                  <TableHead className="text-zinc-400">Nome</TableHead>
                  <TableHead className="text-zinc-400">Email</TableHead>
                  <TableHead className="text-zinc-400">Empresa</TableHead>
                  <TableHead className="text-zinc-400">Status</TableHead>
                  <TableHead className="text-zinc-400">Progresso (Aulas Concluídas)</TableHead>
                  <TableHead className="text-zinc-400">Expiração</TableHead>
                  <TableHead className="text-zinc-400 text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users
                  .filter((u) => {
                    if (companyFilter === "ALL") return true;
                    if (companyFilter === "NONE") return !u.companyId;
                    return u.companyId === companyFilter;
                  })
                  .map((user) => (
                  <TableRow key={user.id} className="border-zinc-800 hover:bg-zinc-900">
                    <TableCell className="font-medium text-zinc-200">{user.name}</TableCell>
                    <TableCell className="text-zinc-400">{user.email}</TableCell>
                    <TableCell>
                      {user.company ? (
                        <Badge variant="secondary" className="bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                          {user.company.name}
                        </Badge>
                      ) : (
                        <span className="text-xs text-zinc-500">Geral</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.status === "ACTIVE" ? "default" : "destructive"}>
                        {user.status === "ACTIVE" ? "Ativo" : "Bloqueado"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-zinc-400 font-medium">
                      {user._count?.lessonProgress || 0} aulas
                    </TableCell>
                    <TableCell className="text-zinc-400">
                      {user.planExpiresAt ? new Date(user.planExpiresAt).toLocaleDateString('pt-BR') : 'Vitalício'}
                    </TableCell>
                    <TableCell className="text-right flex items-center justify-end gap-2">
                      <Link href={`/admin/users/${user.id}`}>
                        <Button variant="outline" size="sm" className="text-zinc-300 hover:text-white border-zinc-700">
                          Ver Perfil
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleStatus(user.id, user.status)}
                        className={user.status === "ACTIVE" ? "border-red-500/20 text-red-500 hover:bg-red-500/10" : "border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/10"}
                      >
                        {user.status === "ACTIVE" ? "Bloquear" : "Desbloquear"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
