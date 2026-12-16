require('dotenv/config');
const { PrismaClient } = require('./src/generated/prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const adminName = process.env.ADMIN_NAME || 'Administrador YouSee';

if (!connectionString) {
  console.error('Erro: defina DATABASE_URL (ou DATABASE_URL_UNPOOLED) no ambiente.');
  process.exit(1);
}

if (!adminEmail || !adminPassword) {
  console.error('Erro: defina ADMIN_EMAIL e ADMIN_PASSWORD no ambiente antes de executar este script.');
  process.exit(1);
}

if (adminPassword.length < 8) {
  console.error('Erro: ADMIN_PASSWORD deve ter no mínimo 8 caracteres.');
  process.exit(1);
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const normalizedEmail = adminEmail.trim().toLowerCase();
  const hashedPassword = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: normalizedEmail },
    update: {
      password: hashedPassword,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    create: {
      name: adminName,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });

  console.log('Admin user created/updated:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
