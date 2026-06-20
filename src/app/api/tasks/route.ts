import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const tasks = await prisma.task.findMany({
      include: { assignee: true },
      orderBy: { createdAt: "desc" },
    })
    return NextResponse.json(tasks)
  } catch (error) {
    return NextResponse.json(
      { error: "Database not connected. Please configure DATABASE_URL." },
      { status: 500 }
    )
  }
}
