import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/auth';

export async function GET(req: Request) {
  try {
    const session = await auth();
    
    if (!session || session.user.role !== 'ADMIN') {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const users = await db.user.findMany({
      where: { role: 'STUDENT' },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        planExpiresAt: true,
        companyId: true,
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        createdAt: true,
        _count: {
          select: {
            lessonProgress: {
              where: { completed: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error("[ADMIN_USERS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

import crypto from "crypto";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail } from "@/lib/email";

function generateSecurePassword(length = 10): string {
  const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(length);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += charset[bytes[i] % charset.length];
  }
  return result;
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { name, email, isLifetime, companyId, courseIds } = await req.json();

    if (!name || !email || typeof name !== "string" || typeof email !== "string") {
      return new NextResponse("Missing fields", { status: 400 });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return new NextResponse("Invalid name or email", { status: 400 });
    }

    const existingUser = await db.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existingUser) {
      return new NextResponse("Email already exists", { status: 400 });
    }

    const rawPassword = generateSecurePassword(10);
    const hashedPassword = await bcrypt.hash(rawPassword, 12);

    // Calculate expiration (+30 days if not lifetime)
    let planExpiresAt = null;
    if (!isLifetime) {
      const date = new Date();
      date.setDate(date.getDate() + 30);
      planExpiresAt = date;
    }

    let resolvedCompanyId: string | null = null;
    if (companyId && typeof companyId === "string" && companyId !== "NONE") {
      const companyExists = await db.company.findUnique({
        where: { id: companyId },
        select: { id: true },
      });
      if (!companyExists) {
        return new NextResponse("Empresa não encontrada", { status: 400 });
      }
      resolvedCompanyId = companyExists.id;
    }

    const validCourseIds = Array.isArray(courseIds)
      ? courseIds.filter((cid): cid is string => typeof cid === "string" && cid.trim().length > 0)
      : [];

    const user = await db.user.create({
      data: {
        name: normalizedName,
        email: normalizedEmail,
        password: hashedPassword,
        role: "STUDENT",
        planExpiresAt,
        companyId: resolvedCompanyId,
        enrolledCourses:
          validCourseIds.length > 0
            ? { connect: validCourseIds.map((cid) => ({ id: cid })) }
            : undefined,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        planExpiresAt: true,
        companyId: true,
        company: {
          select: { id: true, name: true },
        },
        createdAt: true,
      }
    });

    const emailResult = await sendWelcomeEmail({
      to: user.email,
      name: user.name,
      password: rawPassword,
      planExpiresAt: user.planExpiresAt,
    });

    return NextResponse.json({
      ...user,
      generatedPassword: rawPassword,
      emailSent: emailResult.sent,
    });
  } catch (error) {
    console.error("[ADMIN_USERS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
