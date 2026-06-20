/**
 * AI Enhancement API — Features 21-30
 * POST: Run AI-powered code analysis (test gen, docs, refactor, etc.)
 */

import { NextRequest, NextResponse } from "next/server"
import {
  generateTests,
  validateAPIContract,
  detectArchitectureDrift,
  generateDocumentation,
  enforceCodeStandards,
  detectDuplicateLogic,
  suggestRefactoring,
  suggestPerformanceOptimizations,
  analyzeDBQueries,
  detectMicroserviceBoundaries,
} from "@/lib/ai-engine"
import { writeAuditLog } from "@/lib/security"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action, code, filename, userId } = body

    // Audit log the AI action
    if (userId) {
      await writeAuditLog({
        userId,
        action: `AI_${action?.toUpperCase()}`,
        resource: filename || "unknown",
      })
    }

    switch (action) {
      // Feature 21: Generate Tests
      case "generate_tests": {
        const result = await generateTests(code, filename, body.framework)
        return NextResponse.json(result)
      }

      // Feature 22: API Contract Validation
      case "validate_contract": {
        const result = await validateAPIContract(body.backendCode, body.frontendCode, body.endpoint)
        return NextResponse.json(result)
      }

      // Feature 23: Architecture Drift
      case "detect_drift": {
        const result = await detectArchitectureDrift(body.currentStructure, body.baselineStructure)
        return NextResponse.json(result)
      }

      // Feature 24: Auto Documentation
      case "generate_docs": {
        const result = await generateDocumentation(code, filename)
        return NextResponse.json(result)
      }

      // Feature 25: Code Standards
      case "check_standards": {
        const result = await enforceCodeStandards(code, filename, body.standards)
        return NextResponse.json(result)
      }

      // Feature 26: Duplicate Detection
      case "detect_duplicates": {
        const result = await detectDuplicateLogic(body.files || [])
        return NextResponse.json(result)
      }

      // Feature 27: Refactoring Suggestions
      case "suggest_refactor": {
        const result = await suggestRefactoring(code, filename)
        return NextResponse.json(result)
      }

      // Feature 28: Performance Optimization
      case "optimize_performance": {
        const result = await suggestPerformanceOptimizations(code, filename)
        return NextResponse.json(result)
      }

      // Feature 29: DB Query Optimization
      case "optimize_queries": {
        const result = await analyzeDBQueries(code, filename)
        return NextResponse.json(result)
      }

      // Feature 30: Microservice Boundaries
      case "detect_boundaries": {
        const result = await detectMicroserviceBoundaries(body.files || [])
        return NextResponse.json(result)
      }

      default:
        return NextResponse.json(
          {
            error: `Unknown action: ${action}. Valid: generate_tests, validate_contract, detect_drift, generate_docs, check_standards, detect_duplicates, suggest_refactor, optimize_performance, optimize_queries, detect_boundaries`,
          },
          { status: 400 }
        )
    }
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
