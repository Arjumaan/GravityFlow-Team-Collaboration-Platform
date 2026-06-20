"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function getTasks() {
  return prisma.task.findMany({
    include: { assignee: true },
    orderBy: { createdAt: "desc" },
  })
}

export async function createTask(data: {
  title: string
  description?: string
  priority?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
  assigneeId?: string
}) {
  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description || null,
      priority: data.priority || "MEDIUM",
      assigneeId: data.assigneeId || null,
    },
  })
  revalidatePath("/")
  return task
}

export async function updateTaskStatus(
  taskId: string,
  status: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE"
) {
  const task = await prisma.task.update({
    where: { id: taskId },
    data: { status },
  })
  revalidatePath("/")
  return task
}

export async function updateTask(
  taskId: string,
  data: {
    title?: string
    description?: string
    priority?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
    status?: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE"
    assigneeId?: string | null
  }
) {
  const task = await prisma.task.update({
    where: { id: taskId },
    data,
  })
  revalidatePath("/")
  return task
}

export async function deleteTask(taskId: string) {
  await prisma.task.delete({ where: { id: taskId } })
  revalidatePath("/")
}

export async function assignTask(taskId: string, assigneeId: string | null) {
  const task = await prisma.task.update({
    where: { id: taskId },
    data: { assigneeId },
  })
  revalidatePath("/")
  return task
}

export async function getTeamMembers() {
  return prisma.user.findMany({
    select: { id: true, name: true, email: true, image: true, role: true },
    orderBy: { name: "asc" },
  })
}
