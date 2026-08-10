import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "STUDENT") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id: quizId } = await params;
    const { answers } = await req.json(); // { [questionId]: optionId }

    if (!answers || typeof answers !== 'object') {
      return new NextResponse("Invalid payload", { status: 400 });
    }

    // Fetch quiz with correct answers
    const quiz = await db.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          include: {
            options: true
          }
        }
      }
    });

    if (!quiz) {
      return new NextResponse("Quiz not found", { status: 404 });
    }

    const totalQuestions = quiz.questions.length;
    if (totalQuestions === 0) {
      return new NextResponse("Quiz has no questions", { status: 400 });
    }

    let correctAnswers = 0;

    quiz.questions.forEach((question) => {
      const studentOptionId = answers[question.id];
      const correctOption = question.options.find(o => o.isCorrect);

      if (correctOption && studentOptionId === correctOption.id) {
        correctAnswers++;
      }
    });

    const score = (correctAnswers / totalQuestions) * 10;
    const passed = score >= quiz.minScore;

    // Upsert the attempt (so the student can retry and overwrite their previous attempt if desired)
    const attempt = await db.quizAttempt.upsert({
      where: {
        userId_quizId: {
          userId: session.user.id,
          quizId: quiz.id
        }
      },
      update: {
        score,
        passed,
        createdAt: new Date()
      },
      create: {
        userId: session.user.id,
        quizId: quiz.id,
        score,
        passed
      }
    });

    return NextResponse.json({
      score,
      passed,
      minScore: quiz.minScore,
      correctAnswers,
      totalQuestions
    });
  } catch (error) {
    console.error("[STUDENT_QUIZ_SUBMIT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
