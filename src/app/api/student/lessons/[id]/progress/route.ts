import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/auth';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const resolvedParams = await params;
    
    if (!session || session.user.role !== 'STUDENT') {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { completed } = await req.json();

    const progress = await db.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: session.user.id,
          lessonId: resolvedParams.id
        }
      },
      update: { completed },
      create: {
        userId: session.user.id,
        lessonId: resolvedParams.id,
        completed
      }
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error("[STUDENT_LESSON_PROGRESS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
