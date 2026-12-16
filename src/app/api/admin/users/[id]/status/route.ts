import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/auth';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const resolvedParams = await params;
    
    if (!session || session.user.role !== 'ADMIN') {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { status } = await req.json();

    if (!status || !['ACTIVE', 'BLOCKED'].includes(status)) {
      return new NextResponse("Invalid status", { status: 400 });
    }

    const targetUser = await db.user.findUnique({
      where: { id: resolvedParams.id },
      select: { id: true, role: true },
    });

    if (!targetUser || targetUser.role !== 'STUDENT') {
      return new NextResponse("Student not found", { status: 404 });
    }

    const user = await db.user.update({
      where: { id: resolvedParams.id },
      data: { status },
      select: { id: true, status: true },
    });

    return NextResponse.json(user);
  } catch (error) {
    console.error("[ADMIN_USERS_STATUS_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
