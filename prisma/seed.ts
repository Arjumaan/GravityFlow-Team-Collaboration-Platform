import "dotenv/config";
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Clear existing data to avoid duplicates
  await prisma.notification.deleteMany()
  await prisma.activityLog.deleteMany()
  await prisma.task.deleteMany()
  await prisma.user.deleteMany()

  // 1. Create Users
  const leader = await prisma.user.create({
    data: {
      name: 'Team Leader',
      email: 'leader@gravityflow.io',
      role: 'LEADER',
      image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    },
  })

  const frontendDev = await prisma.user.create({
    data: {
      name: 'Sara (Frontend)',
      email: 'sara@gravityflow.io',
      role: 'MEMBER',
      image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sara',
    },
  })

  const backendDev = await prisma.user.create({
    data: {
      name: 'Alex (Backend)',
      email: 'alex@gravityflow.io',
      role: 'MEMBER',
      image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
    },
  })

  // 2. Create Tasks
  await prisma.task.createMany({
    data: [
      {
        title: 'Design Authentication Flow',
        description: 'Mock up the login and signup flows in Figma.',
        status: 'DONE',
        priority: 'HIGH',
        assigneeId: frontendDev.id,
      },
      {
        title: 'Implement JWT Middleware',
        description: 'Verify NextAuth tokens in the middleware.ts file.',
        status: 'IN_PROGRESS',
        priority: 'CRITICAL',
        assigneeId: backendDev.id,
      },
      {
        title: 'Build Login Form UI',
        description: 'Use shadcn/ui components to build the login form.',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        assigneeId: frontendDev.id,
      },
      {
        title: 'Configure PostgreSQL',
        description: 'Set up Prisma schema and connection string.',
        status: 'REVIEW',
        priority: 'MEDIUM',
        assigneeId: backendDev.id,
      },
      {
        title: 'Integrate GitHub OAuth',
        description: 'Set up the NextAuth provider for GitHub.',
        status: 'TODO',
        priority: 'MEDIUM',
        assigneeId: backendDev.id,
      },
      {
        title: 'Create Dashboard Layout',
        description: 'Build the main sidebar and tab navigation.',
        status: 'DONE',
        priority: 'LOW',
        assigneeId: frontendDev.id,
      },
    ],
  })

  // 3. Create Activity Logs
  await prisma.activityLog.createMany({
    data: [
      {
        userId: leader.id,
        action: 'created the project',
        details: 'Initialized GravityFlow workspace',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2), // 2 days ago
      },
      {
        userId: backendDev.id,
        action: 'moved task to Review',
        details: 'Configure PostgreSQL',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5), // 5 hours ago
      },
      {
        userId: frontendDev.id,
        action: 'completed task',
        details: 'Design Authentication Flow',
        createdAt: new Date(Date.now() - 1000 * 60 * 30), // 30 mins ago
      },
      {
        userId: frontendDev.id,
        action: 'started working on',
        details: 'Build Login Form UI',
        createdAt: new Date(Date.now() - 1000 * 60 * 15), // 15 mins ago
      },
    ],
  })

  // 4. Create Notifications for Leader
  await prisma.notification.createMany({
    data: [
      {
        userId: leader.id,
        title: 'PR Ready for Review',
        message: 'Alex requested review on "Configure PostgreSQL"',
        read: false,
      },
      {
        userId: leader.id,
        title: 'Critical Security Alert',
        message: 'Missing rate limiting detected on POST /api/auth/login',
        read: false,
      },
      {
        userId: leader.id,
        title: 'Welcome to GravityFlow',
        message: 'Your AI-powered Command Center is ready.',
        read: true,
      },
    ],
  })

  console.log('✅ Seeding complete!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
