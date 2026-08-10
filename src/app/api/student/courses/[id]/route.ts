import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "STUDENT") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;

    // Fetch the course with its modules and lessons
    const course = await db.course.findUnique({
      where: {
        id,
      },
      include: {
        modules: {
          orderBy: {
            order: "asc"
          },
          include: {
            lessons: {
              orderBy: {
                order: "asc"
              },
              include: {
                quiz: {
                  include: {
                    questions: {
                      orderBy: { id: "asc" },
                      include: {
                        options: {
                          select: {
                            id: true,
                            text: true,
                            questionId: true,
                          },
                          orderBy: { id: "asc" }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!course) {
      return new NextResponse("Course Not Found", { status: 404 });
    }

    // Fetch the progress for this specific student and course's lessons
    // To do this efficiently, we find all lesson IDs in the course
    const lessonIds = course.modules.flatMap(m => m.lessons.map(l => l.id));

    const progress = await db.lessonProgress.findMany({
      where: {
        userId: session.user.id,
      }
    });

    const quizAttempts = await db.quizAttempt.findMany({
      where: {
        userId: session.user.id,
      }
    });

    // Create a map of lessonId -> completed
    const progressMap: Record<string, boolean> = {};
    progress.forEach(p => {
      progressMap[p.lessonId] = p.completed;
    });

    return NextResponse.json({
      course,
      progress: progressMap,
      quizAttempts
    });
  } catch (error) {
    console.error("[STUDENT_COURSE_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
