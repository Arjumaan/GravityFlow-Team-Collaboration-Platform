/**
 * Deep Monitoring API — Features 41-50
 * GET: Fetch monitoring data (sessions, behavior, idle, health)
 * POST: Record sessions, detect anomalies, summarize chats
 */

import { NextRequest, NextResponse } from "next/server"
import {
  startCodingSession,
  endCodingSession,
  getSessionHistory,
  detectTerminalAnomaly,
  scoreDeveloperBehavior,
  detectTaskDeviation,
  getIdleTimeReport,
  detectContextSwitching,
  summarizeAgentChat,
  recognizeCodeIntent,
  trackPrompt,
  getPromptMetrics,
  getEngineeringHealthDashboard,
} from "@/lib/monitoring"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get("type")
  const userId = searchParams.get("userId")

  try {
    switch (type) {
      // Feature 41: Session History
      case "sessions": {
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 })
        const sessions = await getSessionHistory(userId)
        return NextResponse.json({ sessions })
      }

      // Feature 43: Behavior Score
      case "behavior": {
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 })
        const score = await scoreDeveloperBehavior(userId)
        return NextResponse.json(score)
      }

      // Feature 45: Idle Time Report
      case "idle": {
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 })
        const report = await getIdleTimeReport(userId)
        return NextResponse.json(report)
      }

      // Feature 49: Prompt Metrics
      case "prompts": {
        const metrics = getPromptMetrics(userId || undefined)
        return NextResponse.json(metrics)
      }

      // Feature 50: Engineering Health Dashboard
      case "health": {
        const dashboard = await getEngineeringHealthDashboard()
        return NextResponse.json(dashboard)
      }

      default: {
        // Return full monitoring overview
        const health = await getEngineeringHealthDashboard()
        const prompts = getPromptMetrics()
        return NextResponse.json({ health, prompts })
      }
    }
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action } = body

    switch (action) {
      // Feature 41: Start/End Session
      case "start_session": {
        const session = await startCodingSession(body.userId)
        return NextResponse.json({ success: true, session })
      }

      case "end_session": {
        const session = await endCodingSession(body.sessionId, {
          idleMinutes: body.idleMinutes || 0,
          commandsRun: body.commandsRun || 0,
        })
        return NextResponse.json({ success: true, session })
      }

      // Feature 42: Terminal Anomaly
      case "check_terminal": {
        const result = detectTerminalAnomaly(body.command)
        return NextResponse.json(result)
      }

      // Feature 44: Task Deviation
      case "check_deviation": {
        const result = await detectTaskDeviation(
          body.userId,
          body.assignedFiles || [],
          body.actualFiles || []
        )
        return NextResponse.json(result)
      }

      // Feature 46: Context Switching
      case "check_context_switch": {
        const result = detectContextSwitching(body.events || [])
        return NextResponse.json(result)
      }

      // Feature 47: Chat Summary
      case "summarize_chat": {
        const result = await summarizeAgentChat(body.chatLog)
        return NextResponse.json(result)
      }

      // Feature 48: Code Intent
      case "recognize_intent": {
        const result = await recognizeCodeIntent(body.code, body.filename)
        return NextResponse.json(result)
      }

      // Feature 49: Track Prompt
      case "track_prompt": {
        trackPrompt(body.userId, body.prompt, body.response, body.quality || 0)
        return NextResponse.json({ success: true })
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
    }
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
