"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { Role } from "@prisma/client"

export async function getTeamMembers() {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
    })
    return { success: true, users }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message }
  }
}

export async function updateMemberRole(userId: string, role: Role) {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { role },
    })
    revalidatePath("/")
    return { success: true }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message }
  }
}

export async function removeTeamMember(userId: string) {
  try {
    await prisma.user.delete({
      where: { id: userId },
    })
    revalidatePath("/")
    return { success: true }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message }
  }
}
