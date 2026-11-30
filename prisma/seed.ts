import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../src/generated/prisma/client.js';
async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME;
  const adminPhone = process.env.ADMIN_PHONE;

  if (
    !databaseUrl ||
    !adminEmail ||
    !adminPassword ||
    !adminName ||
    !adminPhone
  ) {
    throw new Error(
      'DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME and ADMIN_PHONE are required',
    );
  }

  const pool = new Pool({
    connectionString: databaseUrl,
  });

  const adapter = new PrismaPg(pool);

  const prisma = new PrismaClient({
    adapter,
  });

  try {
    const existingAdmin = await prisma.user.findUnique({
      where: {
        email: adminEmail,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (existingAdmin) {
      if (existingAdmin.role !== 'ADMIN') {
        throw new Error(
          `A user with email ${adminEmail} already exists and is not an ADMIN.`,
        );
      }

      console.log('Admin already exists. Nothing to create.');
      return;
    }

    const hashedPassword = await bcrypt.hash(
      adminPassword,
      12,
    );

    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        password: hashedPassword,
        phone: adminPhone,
        role: 'ADMIN',
      },
    });

    console.log('Admin user created successfully.');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Admin seed failed:', error);
  process.exit(1);
});