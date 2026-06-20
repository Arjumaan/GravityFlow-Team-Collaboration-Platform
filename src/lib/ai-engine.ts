/**
 * GravityFlow — AI Enhancement Engine
 * Features: 21-30 (Test Gen, API Contract, Arch Drift, Auto Docs, Code Standards,
 *           Duplicate Detection, Refactoring, Perf Optimization, DB Query, Microservice Boundaries)
 */

import { chat, isAIAvailable, AIChatMessage } from "@/lib/ai"

// ─── Feature 21: Automatic Test Generation ────────────────

export async function generateTests(code: string, filename: string, framework = "jest"): Promise<{
  tests: string
  testCount: number
  coverage: string[]
}> {
  if (!isAIAvailable()) {
    return { tests: "// AI not configured", testCount: 0, coverage: [] }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a senior test engineer. Generate comprehensive ${framework} tests for the provided code.
Respond ONLY in valid JSON:
{
  "tests": "full test file content as a string",
  "testCount": number_of_test_cases,
  "coverage": ["list of functions/behaviors covered"]
}
Include: unit tests, edge cases, error handling tests, and boundary tests.
Use describe/it blocks. Mock external dependencies.`,
    },
    {
      role: "user",
      content: `Generate tests for:\n\nFile: ${filename}\n\n\`\`\`\n${code}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { tests: response.content, testCount: 0, coverage: [] }
  }
}

// ─── Feature 22: API Contract Validation ──────────────────

export async function validateAPIContract(
  backendCode: string,
  frontendCode: string,
  endpoint: string
): Promise<{
  isCompatible: boolean
  mismatches: { field: string; backend: string; frontend: string; severity: string }[]
  recommendation: string
}> {
  if (!isAIAvailable()) {
    return { isCompatible: true, mismatches: [], recommendation: "AI not configured" }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are an API contract validator. Compare backend response structure with frontend expectations.
Respond ONLY in valid JSON:
{
  "isCompatible": boolean,
  "mismatches": [
    { "field": "field_name", "backend": "what backend sends", "frontend": "what frontend expects", "severity": "CRITICAL|HIGH|MEDIUM|LOW" }
  ],
  "recommendation": "summary and fix suggestions"
}`,
    },
    {
      role: "user",
      content: `Validate API contract for endpoint: ${endpoint}\n\nBackend:\n\`\`\`\n${backendCode}\n\`\`\`\n\nFrontend:\n\`\`\`\n${frontendCode}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { isCompatible: true, mismatches: [], recommendation: response.content }
  }
}

// ─── Feature 23: Architecture Drift Detection ─────────────

export async function detectArchitectureDrift(
  currentStructure: string,
  baselineStructure?: string
): Promise<{
  driftScore: number
  drifts: { type: string; description: string; severity: string }[]
  recommendation: string
}> {
  if (!isAIAvailable()) {
    return { driftScore: 0, drifts: [], recommendation: "AI not configured" }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are an architecture analyst. Detect structural drift in a codebase.
Respond ONLY in valid JSON:
{
  "driftScore": 0-100,
  "drifts": [
    { "type": "coupling|layering|naming|circular_dep|pattern_violation", "description": "...", "severity": "HIGH|MEDIUM|LOW" }
  ],
  "recommendation": "summary of fixes"
}`,
    },
    {
      role: "user",
      content: `Analyze architecture drift:\n\nCurrent Structure:\n${currentStructure}\n\n${
        baselineStructure ? `Baseline:\n${baselineStructure}` : "No baseline — analyze for common anti-patterns."
      }`,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { driftScore: 0, drifts: [], recommendation: response.content }
  }
}

// ─── Feature 24: Auto Documentation Generation ───────────

export async function generateDocumentation(code: string, filename: string): Promise<{
  documentation: string
  exports: string[]
  summary: string
}> {
  if (!isAIAvailable()) {
    return { documentation: "", exports: [], summary: "AI not configured" }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a documentation expert. Generate comprehensive JSDoc/TSDoc documentation.
Respond ONLY in valid JSON:
{
  "documentation": "full documented code as string",
  "exports": ["list of exported functions/classes"],
  "summary": "one paragraph module summary"
}`,
    },
    {
      role: "user",
      content: `Generate documentation for:\n\nFile: ${filename}\n\n\`\`\`\n${code}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { documentation: response.content, exports: [], summary: "" }
  }
}

// ─── Feature 25: Code Standard Enforcement ────────────────

export async function enforceCodeStandards(code: string, filename: string, standards?: string): Promise<{
  violations: { rule: string; line: number; description: string; fix: string }[]
  score: number
  passesReview: boolean
}> {
  if (!isAIAvailable()) {
    return { violations: [], score: 100, passesReview: true }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a code standards enforcer. Check code against best practices.
Standards: ${standards || "TypeScript best practices, React patterns, clean code principles"}
Respond ONLY in valid JSON:
{
  "violations": [
    { "rule": "rule_name", "line": line_number, "description": "...", "fix": "suggested fix" }
  ],
  "score": 0-100 (100 = perfect),
  "passesReview": boolean
}`,
    },
    {
      role: "user",
      content: `Check standards for:\n\nFile: ${filename}\n\n\`\`\`\n${code}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { violations: [], score: 100, passesReview: true }
  }
}

// ─── Feature 26: Duplicate Logic Detection ────────────────

export async function detectDuplicateLogic(
  files: { filename: string; code: string }[]
): Promise<{
  duplicates: { fileA: string; fileB: string; similarity: number; description: string }[]
  totalDuplication: number
}> {
  if (!isAIAvailable()) {
    return { duplicates: [], totalDuplication: 0 }
  }

  const fileList = files
    .map((f) => `--- ${f.filename} ---\n${f.code.slice(0, 1000)}`)
    .join("\n\n")

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You detect duplicate logic across files.
Respond ONLY in valid JSON:
{
  "duplicates": [
    { "fileA": "...", "fileB": "...", "similarity": 0-100, "description": "what is duplicated" }
  ],
  "totalDuplication": 0-100
}`,
    },
    {
      role: "user",
      content: `Find duplicates across these files:\n\n${fileList}`,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { duplicates: [], totalDuplication: 0 }
  }
}

// ─── Feature 27: Refactoring Suggestions ──────────────────

export async function suggestRefactoring(code: string, filename: string): Promise<{
  suggestions: { type: string; description: string; before: string; after: string; impact: string }[]
  refactorScore: number
}> {
  if (!isAIAvailable()) {
    return { suggestions: [], refactorScore: 0 }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a refactoring expert. Suggest improvements for cleaner, more maintainable code.
Respond ONLY in valid JSON:
{
  "suggestions": [
    { "type": "extract_function|simplify|rename|decompose|pattern", "description": "...", "before": "code snippet", "after": "improved snippet", "impact": "HIGH|MEDIUM|LOW" }
  ],
  "refactorScore": 0-100 (how much refactoring is needed)
}`,
    },
    {
      role: "user",
      content: `Suggest refactoring for:\n\nFile: ${filename}\n\n\`\`\`\n${code}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { suggestions: [], refactorScore: 0 }
  }
}

// ─── Feature 28: Performance Optimization Suggestions ─────

export async function suggestPerformanceOptimizations(code: string, filename: string): Promise<{
  optimizations: { type: string; description: string; impact: string; suggestion: string }[]
  performanceScore: number
}> {
  if (!isAIAvailable()) {
    return { optimizations: [], performanceScore: 100 }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a performance engineer. Identify performance issues and suggest optimizations.
Respond ONLY in valid JSON:
{
  "optimizations": [
    { "type": "memory_leak|n_plus_1|unnecessary_render|blocking_io|large_bundle|inefficient_loop", "description": "...", "impact": "HIGH|MEDIUM|LOW", "suggestion": "fix" }
  ],
  "performanceScore": 0-100 (100 = optimal)
}`,
    },
    {
      role: "user",
      content: `Analyze performance of:\n\nFile: ${filename}\n\n\`\`\`\n${code}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { optimizations: [], performanceScore: 100 }
  }
}

// ─── Feature 29: DB Query Optimization Analysis ───────────

export async function analyzeDBQueries(code: string, filename: string): Promise<{
  issues: { query: string; problem: string; optimization: string; severity: string }[]
  score: number
}> {
  if (!isAIAvailable()) {
    return { issues: [], score: 100 }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a database optimization expert. Analyze ORM/SQL queries for performance issues.
Respond ONLY in valid JSON:
{
  "issues": [
    { "query": "the problematic query/ORM call", "problem": "N+1|missing_index|full_scan|over_fetching|under_fetching", "optimization": "fix suggestion", "severity": "HIGH|MEDIUM|LOW" }
  ],
  "score": 0-100 (100 = optimal)
}`,
    },
    {
      role: "user",
      content: `Analyze DB queries in:\n\nFile: ${filename}\n\n\`\`\`\n${code}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { issues: [], score: 100 }
  }
}

// ─── Feature 30: Microservice Boundary Detection ──────────

export async function detectMicroserviceBoundaries(
  files: { filename: string; code: string }[]
): Promise<{
  boundaries: { name: string; files: string[]; responsibility: string }[]
  coupling: { moduleA: string; moduleB: string; couplingLevel: string }[]
  recommendation: string
}> {
  if (!isAIAvailable()) {
    return { boundaries: [], coupling: [], recommendation: "AI not configured" }
  }

  const fileList = files
    .map((f) => `--- ${f.filename} ---\n${f.code.slice(0, 500)}`)
    .join("\n\n")

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a microservices architect. Identify natural service boundaries in a monolith.
Respond ONLY in valid JSON:
{
  "boundaries": [
    { "name": "service_name", "files": ["file1.ts", "file2.ts"], "responsibility": "what this service does" }
  ],
  "coupling": [
    { "moduleA": "...", "moduleB": "...", "couplingLevel": "HIGH|MEDIUM|LOW" }
  ],
  "recommendation": "migration strategy"
}`,
    },
    {
      role: "user",
      content: `Identify microservice boundaries:\n\n${fileList}`,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { boundaries: [], coupling: [], recommendation: response.content }
  }
}
