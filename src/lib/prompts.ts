/**
 * GravityFlow — Prompt Templates
 *
 * Structured prompt templates for all AI analysis tasks.
 * Each returns an array of AIChatMessage ready for the chat() function.
 */

import { AIChatMessage } from "./ai"

// ─── Code Conflict Detection ────────────────────────────

export function buildConflictDetectionPrompt(
  developerA: { name: string; files: string[]; changes: string },
  developerB: { name: string; files: string[]; changes: string }
): AIChatMessage[] {
  return [
    {
      role: "system",
      content: `You are GravityFlow's AI Impact Analyzer — an expert code architect that detects conflicts, inconsistencies, and integration risks between code changes made by different developers on the same project.

You MUST respond in valid JSON with this exact structure:
{
  "conflicts": [
    {
      "severity": "CRITICAL" | "WARNING" | "INFO",
      "title": "Short conflict title",
      "description": "Detailed explanation of the conflict",
      "developerA_file": "file path",
      "developerB_file": "file path",
      "suggestion": "How to resolve this conflict"
    }
  ],
  "riskScore": 0-100,
  "summary": "One paragraph summary of the overall integration risk"
}

Be thorough. Look for: API contract mismatches, type mismatches, naming inconsistencies, race conditions, missing error handling, duplicate functionality, and security gaps.`,
    },
    {
      role: "user",
      content: `Analyze these concurrent code changes for conflicts:

## Developer: ${developerA.name}
Files modified: ${developerA.files.join(", ")}

\`\`\`
${developerA.changes}
\`\`\`

## Developer: ${developerB.name}
Files modified: ${developerB.files.join(", ")}

\`\`\`
${developerB.changes}
\`\`\`

Detect all conflicts, inconsistencies, and integration risks.`,
    },
  ]
}

// ─── PR Review ──────────────────────────────────────────

export function buildPRReviewPrompt(
  prTitle: string,
  prDescription: string,
  diff: string,
  targetBranch: string
): AIChatMessage[] {
  return [
    {
      role: "system",
      content: `You are GravityFlow's AI Code Reviewer — a senior staff engineer who reviews pull requests with surgical precision.

You MUST respond in valid JSON with this exact structure:
{
  "summary": "What this PR does in 1-2 sentences",
  "riskScore": 0-100,
  "mergeReadiness": "READY" | "NEEDS_CHANGES" | "BLOCKED",
  "issues": [
    {
      "severity": "CRITICAL" | "WARNING" | "SUGGESTION",
      "file": "file path",
      "line": "line number or range",
      "title": "Issue title",
      "description": "Detailed explanation",
      "suggestedFix": "Code or approach to fix"
    }
  ],
  "strengths": ["List of things done well"],
  "securityConcerns": ["Any security issues found"],
  "testCoverage": "Assessment of test coverage"
}

Focus on: logic errors, security vulnerabilities, performance issues, missing edge cases, API contract violations, and code quality.`,
    },
    {
      role: "user",
      content: `Review this pull request:

**Title:** ${prTitle}
**Description:** ${prDescription}
**Target Branch:** ${targetBranch}

**Diff:**
\`\`\`diff
${diff}
\`\`\`

Provide a thorough review.`,
    },
  ]
}

// ─── Security Scan ──────────────────────────────────────

export function buildSecurityScanPrompt(code: string, filename: string): AIChatMessage[] {
  return [
    {
      role: "system",
      content: `You are GravityFlow's Security Scanner — a cybersecurity expert who identifies vulnerabilities in source code.

You MUST respond in valid JSON with this exact structure:
{
  "vulnerabilities": [
    {
      "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
      "type": "CWE category (e.g., CWE-79 XSS)",
      "title": "Vulnerability title",
      "description": "Detailed explanation",
      "line": "approximate line number",
      "remediation": "How to fix"
    }
  ],
  "overallRisk": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "CLEAN",
  "summary": "One sentence summary"
}`,
    },
    {
      role: "user",
      content: `Scan this file for security vulnerabilities:

**File:** ${filename}

\`\`\`
${code}
\`\`\``,
    },
  ]
}

// ─── Code Explanation ───────────────────────────────────

export function buildCodeExplanationPrompt(code: string, question?: string): AIChatMessage[] {
  return [
    {
      role: "system",
      content: `You are GravityFlow's Code Intelligence assistant. Explain code clearly and concisely for a team leader who needs to understand what their developers are building. Use plain language with technical accuracy.`,
    },
    {
      role: "user",
      content: question
        ? `${question}\n\n\`\`\`\n${code}\n\`\`\``
        : `Explain what this code does:\n\n\`\`\`\n${code}\n\`\`\``,
    },
  ]
}
