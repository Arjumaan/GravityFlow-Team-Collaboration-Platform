/**
 * Security Audit API — Features 2, 3, 4, 5, 10
 * GET: Fetch audit logs with filters
 * POST: Write audit log entry
 */

import { NextRequest, NextResponse } from "next/server"
import {
  writeAuditLog,
  getAuditLogs,
  detectActivityAnomaly,
  generateComplianceReport,
  isIPAllowed,
} from "@/lib/security"

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1"

  if (!isIPAllowed(ip)) {
    return NextResponse.json({ error: "IP not allowed" }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const action = searchParams.get("action") || undefined
  const type = searchParams.get("type") // "logs" | "anomaly" | "compliance"
  const userId = searchParams.get("userId") || undefined

  try {
    if (type === "anomaly" && userId) {
      const result = await detectActivityAnomaly(userId)
      return NextResponse.json(result)
    }

    if (type === "compliance") {
      const from = searchParams.get("from")
      const to = searchParams.get("to")
      const report = await generateComplianceReport({
        from: from ? new Date(from) : new Date(Date.now() - 30 * 24 * 3600_000),
        to: to ? new Date(to) : new Date(),
      })
      return NextResponse.json(report)
    }

    const logs = await getAuditLogs({
      userId: userId,
      action: action,
      limit: 100,
    })
    return NextResponse.json({ logs })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1"

    const log = await writeAuditLog({
      userId: body.userId,
      action: body.action,
      resource: body.resource,
      ipAddress: ip,
      status: body.status,
      details: body.details,
    })

    return NextResponse.json({ success: true, log })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
