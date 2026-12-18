import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function requireActiveStudent() {
  const session = await auth();
  if (!session?.user || session.user.role !== "STUDENT") {
    return {
      error: new NextResponse("Unauthorized", { status: 401 }),
      user: null,
    };
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      planExpiresAt: true,
      companyId: true,
    },
  });

  if (!user || user.role !== "STUDENT") {
    return {
      error: new NextResponse("Unauthorized", { status: 401 }),
      user: null,
    };
  }

  if (user.status === "BLOCKED") {
    return {
      error: new NextResponse("Account is blocked", { status: 403 }),
      user: null,
    };
  }

  if (user.planExpiresAt && user.planExpiresAt < new Date()) {
    return {
      error: new NextResponse("Plan expired", { status: 403 }),
      user: null,
    };
  }

  return { error: null, user };
}

export function getStudentCourseFilter(user: { id: string; companyId: string | null }) {
  return user.companyId
    ? {
        OR: [
          { companies: { some: { id: user.companyId } } },
          { enrolledUsers: { some: { id: user.id } } },
        ],
      }
    : {
        OR: [
          { enrolledUsers: { some: { id: user.id } } },
          { allowGeneralAccess: true },
        ],
      };
}
