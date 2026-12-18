import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveStudent, getStudentCourseFilter } from "@/lib/auth-guards";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error, user } = await requireActiveStudent();
    if (error || !user) return error;

    const { id: quizId } = await params;
    const { answers } = await req.json(); // { [questionId]: optionId }

    if (!answers || typeof answers !== 'object') {
      return new NextResponse("Invalid payload", { status: 400 });
    }

    // Fetch quiz with correct answers ONLY if student has access to its course
    const quiz = await db.quiz.findFirst({
      where: {
        id: quizId,
        lesson: {
          module: {
            course: getStudentCourseFilter(user),
          },
        },
      },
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
          userId: user.id,
          quizId: quiz.id
        }
      },
      update: {
        score,
        passed,
        createdAt: new Date()
      },
      create: {
        userId: user.id,
        quizId: quiz.id,
        score,
        passed
      }
    });

    // If student passed the quiz, automatically mark the lesson as completed
    if (passed) {
      await db.lessonProgress.upsert({
        where: {
          userId_lessonId: {
            userId: user.id,
            lessonId: quiz.lessonId,
          },
        },
        update: { completed: true },
        create: {
          userId: user.id,
          lessonId: quiz.lessonId,
          completed: true,
        },
      });
    }

    return NextResponse.json({
      id: attempt.id,
      quizId: quiz.id,
      lessonId: quiz.lessonId,
      score,
      passed,
      minScore: quiz.minScore,
      correctAnswers,
      totalQuestions,
      lessonCompleted: passed,
    });
  } catch (error) {
    console.error("[STUDENT_QUIZ_SUBMIT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
