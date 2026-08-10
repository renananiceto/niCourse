import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL!;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const studentPassword = await bcrypt.hash('student123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@lms.com' },
    update: {},
    create: {
      email: 'admin@lms.com',
      name: 'Administrador',
      password: adminPassword,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  const student = await prisma.user.upsert({
    where: { email: 'aluno@lms.com' },
    update: {},
    create: {
      email: 'aluno@lms.com',
      name: 'Aluno Teste',
      password: studentPassword,
      role: 'STUDENT',
      status: 'ACTIVE',
    },
  });

  // Criar um curso de exemplo
  const course = await prisma.course.create({
    data: {
      title: 'Curso Completo de Next.js',
      description: 'Aprenda Next.js 15, React e Tailwind CSS',
      modules: {
        create: [
          {
            title: 'Módulo 1: Introdução',
            order: 1,
            lessons: {
              create: [
                {
                  title: 'O que é Next.js?',
                  youtubeUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
                  duration: 10,
                  order: 1,
                },
                {
                  title: 'Instalação e Setup',
                  youtubeUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
                  duration: 15,
                  order: 2,
                }
              ]
            }
          }
        ]
      }
    }
  });

  console.log({ admin, student, course });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
