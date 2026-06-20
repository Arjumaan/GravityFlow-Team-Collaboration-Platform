"use server"

import { prisma } from "@/lib/prisma"

export async function getActivityLogs() {
  try {
    const logs = await prisma.activityLog.findMany({
      take: 20,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true, image: true, email: true } } },
    })
    return { success: true, logs }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message }
  }
}

export async function logActivity(userId: string, action: string, details?: string) {
  try {
    await prisma.activityLog.create({
      data: { userId, action, details },
    })
    return { success: true }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message }
  }
}
