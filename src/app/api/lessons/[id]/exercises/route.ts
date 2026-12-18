import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { id } = await params;

    const quiz = await db.quiz.findUnique({
      where: { lessonId: id },
      include: {
        questions: {
          include: {
            options: true
          },
          orderBy: {
            id: 'asc' // or any other ordering you prefer, usually maintaining insertion order is fine
          }
        }
      }
    });

    return NextResponse.json(quiz || null);
  } catch (error) {
    console.error("[LESSON_EXERCISES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id: lessonId } = await params;
    const { title, minScore, questions } = await req.json();

    if (!title || typeof minScore !== 'number' || !Array.isArray(questions)) {
      return new NextResponse("Invalid data", { status: 400 });
    }

    // Since updating deeply nested arrays is extremely complex with standard upserts,
    // the cleanest approach for a complete quiz replacement is to delete the old one
    // and recreate it entirely within a transaction.
    // This perfectly handles added/removed questions and options.

    const transaction = await db.$transaction(async (tx) => {
      // 1. Delete existing quiz if it exists
      const existingQuiz = await tx.quiz.findUnique({ where: { lessonId } });
      if (existingQuiz) {
        await tx.quiz.delete({ where: { id: existingQuiz.id } });
      }

      // 2. Create the new quiz with all nested questions and options
      const newQuiz = await tx.quiz.create({
        data: {
          title,
          minScore,
          lessonId,
          questions: {
            create: questions.map((q: any) => ({
              text: q.text,
              options: {
                create: q.options.map((o: any) => ({
                  text: o.text,
                  isCorrect: o.isCorrect
                }))
              }
            }))
          }
        },
        include: {
          questions: {
            include: {
              options: true
            }
          }
        }
      });

      return newQuiz;
    });

    return NextResponse.json(transaction);
  } catch (error) {
    console.error("[LESSON_EXERCISES_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
