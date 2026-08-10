import { db } from './src/lib/db';

async function main() {
  const quizzes = await db.quiz.findMany({
    include: { lesson: true }
  });
  console.log(JSON.stringify(quizzes, null, 2));
}

main().catch(console.error).finally(() => process.exit(0));
