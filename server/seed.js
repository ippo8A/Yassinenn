const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("Starting database seed...");

  const adminPassword = await bcrypt.hash("admin123", 10);
  const devPassword = await bcrypt.hash("dev123", 10);

  // Upsert Admin
  const admin = await prisma.user.upsert({
    where: { email: "admin@yacinetech.com" },
    update: {
      password: adminPassword,
      role: "ADMIN"
    },
    create: {
      name: "Administrateur",
      email: "admin@yacinetech.com",
      password: adminPassword,
      role: "ADMIN",
    },
  });

  // Upsert Developer
  const dev = await prisma.user.upsert({
    where: { email: "dev@yacinetech.com" },
    update: {
      password: devPassword,
      role: "DEVELOPER"
    },
    create: {
      name: "Développeur",
      email: "dev@yacinetech.com",
      password: devPassword,
      role: "DEVELOPER",
    },
  });

  console.log("Seeding finished successfully.");
  console.log("Test Accounts created:");
  console.log(`- Admin: ${admin.email} / admin123`);
  console.log(`- Dev: ${dev.email} / dev123`);
}

main()
  .catch((e) => {
    console.error("Seeding failed:");
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
