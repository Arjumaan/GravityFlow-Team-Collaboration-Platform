/**
 * Security Scan API — Features 8, 9
 * POST: Run AI vulnerability scan + secret leak detection on code
 */

import { NextRequest, NextResponse } from "next/server"
import { aiVulnerabilityScan, scanForSecrets, writeAuditLog } from "@/lib/security"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { code, filename, userId } = body

    if (!code) {
      return NextResponse.json({ error: "Missing code to scan" }, { status: 400 })
    }

    // Feature 9: Secret leak detection (always runs — no AI needed)
    const secretLeaks = scanForSecrets(code)

    // Feature 8: AI vulnerability scan
    const vulnReport = await aiVulnerabilityScan(code, filename || "unknown")

    // Feature 2: Log the scan action
    await writeAuditLog({
      userId: userId,
      action: "SECURITY_SCAN",
      resource: filename || "unknown",
      details: {
        secretLeaksFound: secretLeaks.length,
        aiRisk: vulnReport.overallRisk,
      },
    })

    return NextResponse.json({
      secretLeaks,
      aiScan: vulnReport,
      totalIssues: secretLeaks.length + (vulnReport.vulnerabilities?.length || 0),
    })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
