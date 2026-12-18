import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { id } = await params;
    const { companyId } = await req.json();

    const targetUser = await db.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!targetUser || targetUser.role !== "STUDENT") {
      return new NextResponse("Aluno não encontrado", { status: 404 });
    }

    let resolvedCompanyId: string | null = null;
    if (companyId && typeof companyId === "string" && companyId !== "NONE") {
      const company = await db.company.findUnique({
        where: { id: companyId },
        select: { id: true },
      });
      if (!company) {
        return new NextResponse("Empresa não encontrada", { status: 404 });
      }
      resolvedCompanyId = company.id;
    }

    const updated = await db.user.update({
      where: { id },
      data: { companyId: resolvedCompanyId },
      select: {
        id: true,
        companyId: true,
        company: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[ADMIN_USER_COMPANY_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
