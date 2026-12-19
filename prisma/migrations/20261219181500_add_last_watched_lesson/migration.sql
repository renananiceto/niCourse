-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastWatchedAt" TIMESTAMP(3),
ADD COLUMN     "lastWatchedLessonId" TEXT;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_lastWatchedLessonId_fkey" FOREIGN KEY ("lastWatchedLessonId") REFERENCES "Lesson"("id") ON DELETE SET NULL ON UPDATE CASCADE;
