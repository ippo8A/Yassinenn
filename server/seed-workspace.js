const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function seed() {
  const hashed = await bcrypt.hash('admin123', 10);
  const ws = await prisma.workspace.create({
    data: {
      name: 'YacineTech Agency',
      slug: 'yacinetech',
      website: 'https://yacinetech.com',
      plan: 'pro',
      users: {
        create: {
          name: 'Yacine Admin',
          email: 'admin@yacinetech.com',
          password: hashed,
          role: 'ADMIN'
        }
      },
      subscription: { create: { plan: 'pro', status: 'active' } }
    }
  });
  console.log('SUCCESS - Workspace created:', ws.slug);
  await prisma.$disconnect();
}

seed().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
