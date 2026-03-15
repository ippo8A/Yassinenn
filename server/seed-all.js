const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const randomChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const generateDate = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d;
};

async function main() {
  console.log('🗑️  Cleaning existing data...');
  await prisma.activityLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.projectFile.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.projectTask.deleteMany();
  await prisma.projectAssignment.deleteMany();
  await prisma.projectRequest.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.portfolio.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();

  console.log('🌱 Starting single-agency seed process for YacineTech...');

  const globalPassword = await bcrypt.hash('Admin@123', 10);
  const devPassword = await bcrypt.hash('Dev@123', 10);

  // 1. Create Admin
  const admin = await prisma.user.create({
    data: { name: 'Yacine Admin', email: 'admin@yacinetech.com', password: globalPassword, role: 'ADMIN' }
  });
  console.log(`   ✅ Admin created: ${admin.email}`);

  // 2. Create Developers
  const devNames = ['Anas Dev', 'Salma Code', 'Youssef Fullstack', 'Amina Front'];
  const developers = [];
  for (let i = 0; i < devNames.length; i++) {
    const dev = await prisma.user.create({
      data: { name: devNames[i], email: `dev${i + 1}@yacinetech.com`, password: devPassword, role: 'DEVELOPER' }
    });
    developers.push(dev);
  }
  console.log(`   ✅ ${developers.length} developers created`);

  // 3. Create Services
  const services = [
    { title: 'Site Vitrine', description: 'Présentation professionnelle avec 5 pages', startingPrice: 5000 },
    { title: 'E-Commerce', description: 'Boutique en ligne complète avec paiement', startingPrice: 15000 },
    { title: 'Application Web Sur-Mesure', description: 'SaaS ou outil métier', startingPrice: 30000 }
  ];
  for (const s of services) {
    await prisma.service.create({ data: s });
  }

  // 4. Create Portfolio
  const portfolios = [
    { title: 'Boutique Fashion', description: 'E-commerce mode femme', techStack: 'Next.js, Tailwind, Stripe', image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=500' },
    { title: 'Cabinet Dentaire', description: 'Prise de RDV en ligne', techStack: 'React, Node.js', image: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=500' }
  ];
  for (const p of portfolios) {
    await prisma.portfolio.create({ data: p });
  }

  // 5. Create Projects
  const statuses = ['pending', 'approved', 'active', 'review', 'completed', 'delivered'];
  const types = ['Site Vitrine', 'Boutique E-commerce', 'Application Mobile', 'Autre'];
  
  const createdProjects = [];
  
  for (let i = 1; i <= 15; i++) {
    const isCompleted = i % 3 === 0;
    const status = isCompleted ? 'completed' : randomChoice(statuses.filter(s => s !== 'completed' && s !== 'delivered'));
    const isAssigned = status !== 'pending' && status !== 'approved';
    const numDevs = isAssigned ? randomInt(1, 2) : 0;
    
    const p = await prisma.projectRequest.create({
      data: {
        name: `Client XYZ ${i}`,
        email: `client${i}@xyz.com`,
        projectType: randomChoice(types),
        budget: randomChoice(['< 10k DH', '10k - 50k DH', '> 50k DH']),
        description: `Besoin d'un projet de type ${randomChoice(types)} pour notre entreprise.`,
        deadline: `Dans ${randomInt(1, 4)} mois`,
        status: status,
        actualRevenue: isCompleted ? randomInt(5000, 45000) : null,
        createdAt: generateDate(randomInt(2, 60))
      }
    });

    // Assignments
    const assignedDevs = [];
    if (numDevs > 0) {
      const shuffledDevs = [...developers].sort(() => 0.5 - Math.random());
      for (let j = 0; j < numDevs; j++) {
        assignedDevs.push(shuffledDevs[j]);
        await prisma.projectAssignment.create({
          data: { projectId: p.id, developerId: shuffledDevs[j].id, assignedByAdmin: admin.email }
        });
      }
    }
    
    // Tasks
    if (isAssigned) {
      for (let t = 1; t <= 4; t++) {
        await prisma.projectTask.create({
          data: {
            projectId: p.id,
            title: `Tâche ${t} pour projet ${p.id}`,
            description: `Détails de la tâche ${t}...`,
            status: randomChoice(['todo', 'in-progress', 'review', 'done']),
            priority: randomChoice(['low', 'medium', 'high']),
            assignedTo: assignedDevs.length > 0 ? randomChoice(assignedDevs).id : null
          }
        });
      }
    }

    // Files
    if (isAssigned) {
      await prisma.projectFile.create({
        data: {
          projectId: p.id,
          fileName: `Cahier_des_Charges_${p.id}.pdf`,
          fileUrl: `http://localhost:5000/uploads/dummy.pdf`,
          fileType: 'application/pdf',
          uploadedBy: admin.id
        }
      });
    }

    // Activity Logs
    await prisma.activityLog.create({
        data: { projectId: p.id, userId: null, action: 'PROJECT_CREATED', details: 'Le client a soumis la demande de projet' }
    });

    createdProjects.push(p);
  }
  
  console.log(`   ✅ 15 projects created with Kanban tasks and files`);

  // 6. Global chat (Admin + Dev 1)
  await prisma.chatMessage.create({
    data: { senderId: admin.id, receiverId: developers[0].id, message: "Bonjour Anas, prêt pour la nouvelle journée ?" }
  });
  await prisma.chatMessage.create({
    data: { senderId: developers[0].id, receiverId: admin.id, message: "Bonjour Yacine ! Oui, je commence avec le backend du nouveau client." }
  });
  console.log(`   ✅ Chat messages seeded`);

  console.log('═══════════════════════════════════════════════════════');
  console.log('🎉 SINGLE-AGENCY SECONDAIRE SEEDED SUCCESSFULLY!');
  console.log('KEY CREDENTIALS:');
  console.log(`  Admin: admin@yacinetech.com / Admin@123`);
  console.log(`  Developer: dev1@yacinetech.com / Dev@123`);
  console.log('═══════════════════════════════════════════════════════');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
