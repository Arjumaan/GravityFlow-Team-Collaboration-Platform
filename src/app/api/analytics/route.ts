/**
 * Analytics API — Features 11-20
 * GET: Fetch computed analytics (productivity, sprint, bottleneck, workload, burnout)
 */

import { NextRequest, NextResponse } from "next/server"
import {
  calculateProductivity,
  getSprintPerformance,
  detectBottlenecks,
  analyzeWorkloadBalance,
  detectBurnoutRisk,
  recordDeveloperMetrics,
} from "@/lib/analytics"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get("type")
  const userId = searchParams.get("userId")

  try {
    switch (type) {
      // Feature 11: Developer Productivity
      case "productivity": {
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 })
        const result = await calculateProductivity(userId)
        return NextResponse.json(result)
      }

      // Feature 16: Sprint Performance
      case "sprint": {
        const days = parseInt(searchParams.get("days") || "14")
        const result = await getSprintPerformance(days)
        return NextResponse.json(result)
      }

      // Feature 17: Bottleneck Detection
      case "bottlenecks": {
        const result = await detectBottlenecks()
        return NextResponse.json(result)
      }

      // Feature 18: Workload Balance
      case "workload": {
        const result = await analyzeWorkloadBalance()
        return NextResponse.json(result)
      }

      // Feature 20: Burnout Detection
      case "burnout": {
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 })
        const result = await detectBurnoutRisk(userId)
        return NextResponse.json(result)
      }

      default: {
        // Return all analytics overview
        const sprint = await getSprintPerformance()
        const bottlenecks = await detectBottlenecks()
        const workload = await analyzeWorkloadBalance()
        return NextResponse.json({ sprint, bottlenecks, workload })
      }
    }
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// POST: Record metrics snapshot for a developer
export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json()
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 })

    const metric = await recordDeveloperMetrics(userId)
    return NextResponse.json({ success: true, metric })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
