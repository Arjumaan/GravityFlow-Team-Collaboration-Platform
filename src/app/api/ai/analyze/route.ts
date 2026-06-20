import { NextRequest, NextResponse } from "next/server"
import { chat, isAIAvailable } from "@/lib/ai"
import {
  buildConflictDetectionPrompt,
  buildPRReviewPrompt,
  buildSecurityScanPrompt,
  buildCodeExplanationPrompt,
} from "@/lib/prompts"

export async function POST(req: NextRequest) {
  try {
    if (!isAIAvailable()) {
      return NextResponse.json(
        {
          error: "No AI provider configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY in .env",
        },
        { status: 503 }
      )
    }

    const body = await req.json()
    const { action } = body

    switch (action) {
      // ─── Conflict Detection ──────────────────────
      case "detect_conflicts": {
        const { developerA, developerB } = body
        if (!developerA || !developerB) {
          return NextResponse.json({ error: "Missing developerA or developerB" }, { status: 400 })
        }

        const messages = buildConflictDetectionPrompt(developerA, developerB)
        const response = await chat(messages)

        let parsed
        try {
          parsed = JSON.parse(response.content)
        } catch {
          parsed = { raw: response.content }
        }

        return NextResponse.json({
          result: parsed,
          provider: response.provider,
          model: response.model,
          usage: response.usage,
        })
      }

      // ─── PR Review ──────────────────────────────
      case "review_pr": {
        const { title, description, diff, targetBranch } = body
        if (!diff) {
          return NextResponse.json({ error: "Missing diff" }, { status: 400 })
        }

        const messages = buildPRReviewPrompt(
          title || "Untitled PR",
          description || "",
          diff,
          targetBranch || "main"
        )
        const response = await chat(messages)

        let parsed
        try {
          parsed = JSON.parse(response.content)
        } catch {
          parsed = { raw: response.content }
        }

        return NextResponse.json({
          result: parsed,
          provider: response.provider,
          model: response.model,
          usage: response.usage,
        })
      }

      // ─── Security Scan ──────────────────────────
      case "security_scan": {
        const { code, filename } = body
        if (!code) {
          return NextResponse.json({ error: "Missing code" }, { status: 400 })
        }

        const messages = buildSecurityScanPrompt(code, filename || "unknown")
        const response = await chat(messages)

        let parsed
        try {
          parsed = JSON.parse(response.content)
        } catch {
          parsed = { raw: response.content }
        }

        return NextResponse.json({
          result: parsed,
          provider: response.provider,
          model: response.model,
          usage: response.usage,
        })
      }

      // ─── Code Explanation ───────────────────────
      case "explain": {
        const { code, question } = body
        if (!code) {
          return NextResponse.json({ error: "Missing code" }, { status: 400 })
        }

        const messages = buildCodeExplanationPrompt(code, question)
        const response = await chat(messages)

        return NextResponse.json({
          result: { explanation: response.content },
          provider: response.provider,
          model: response.model,
          usage: response.usage,
        })
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}. Valid: detect_conflicts, review_pr, security_scan, explain` },
          { status: 400 }
        )
    }
  } catch (error: unknown) {
    console.error("[AI Analyze Error]", error)
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "AI analysis failed" },
      { status: 500 }
    )
  }
}
