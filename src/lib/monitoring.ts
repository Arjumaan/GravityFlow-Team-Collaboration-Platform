/**
 * GravityFlow — Deep Monitoring Engine
 * Features: 41-50 (Session Replay, Terminal Anomaly, Behavior Scoring, Task Deviation,
 *           Idle Tracking, Context Switching, Chat Summary, Code Intent, Prompt Tracking, Health Dashboard)
 */

import { prisma } from "@/lib/prisma"
import { chat, isAIAvailable, AIChatMessage } from "@/lib/ai"

// ─── Feature 41: Live Coding Session Replay ───────────────

export async function startCodingSession(userId: string) {
  return prisma.codingSession.create({
    data: { userId },
  })
}

export async function endCodingSession(sessionId: string, stats: { idleMinutes: number; commandsRun: number }) {
  return prisma.codingSession.update({
    where: { id: sessionId },
    data: {
      endTime: new Date(),
      idleTimeMinutes: stats.idleMinutes,
      commandsRun: stats.commandsRun,
    },
  })
}

export async function getSessionHistory(userId: string, limit = 20) {
  return prisma.codingSession.findMany({
    where: { userId },
    orderBy: { startTime: "desc" },
    take: limit,
  })
}

// ─── Feature 42: Terminal Anomaly Detection ───────────────

const DANGEROUS_COMMANDS = [
  "rm -rf",
  "sudo rm",
  "DROP TABLE",
  "DROP DATABASE",
  "chmod 777",
  "curl | bash",
  "wget | sh",
  "> /dev/sda",
  "mkfs.",
  "dd if=",
  ":(){:|:&};:",
  "nc -e",
  "nmap",
]

const SUSPICIOUS_PATTERNS = [
  { pattern: /curl\s+.*\|\s*(bash|sh)/i, reason: "Piping remote script to shell" },
  { pattern: /eval\s*\(/i, reason: "Dynamic code evaluation" },
  { pattern: /base64\s+(--decode|-d)/i, reason: "Base64 decoding (possible obfuscation)" },
  { pattern: /\/etc\/shadow/i, reason: "Accessing password file" },
  { pattern: /netcat|ncat/i, reason: "Network utility (possible backdoor)" },
]

export function detectTerminalAnomaly(command: string): {
  isAnomalous: boolean
  severity: string
  reasons: string[]
} {
  const reasons: string[] = []
  let severity = "LOW"

  // Check dangerous commands
  for (const dangerous of DANGEROUS_COMMANDS) {
    if (command.toLowerCase().includes(dangerous.toLowerCase())) {
      reasons.push(`Dangerous command detected: ${dangerous}`)
      severity = "CRITICAL"
    }
  }

  // Check suspicious patterns
  for (const { pattern, reason } of SUSPICIOUS_PATTERNS) {
    if (pattern.test(command)) {
      reasons.push(reason)
      if (severity !== "CRITICAL") severity = "HIGH"
    }
  }

  // Unusually long command
  if (command.length > 500) {
    reasons.push("Unusually long command (possible injection)")
    if (severity === "LOW") severity = "MEDIUM"
  }

  return {
    isAnomalous: reasons.length > 0,
    severity,
    reasons,
  }
}

// ─── Feature 43: AI Behavior Scoring ──────────────────────

export async function scoreDeveloperBehavior(userId: string): Promise<{
  score: number
  grade: string
  metrics: Record<string, number>
}> {
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 3600_000)

  const [sessions, activities, tasks] = await Promise.all([
    prisma.codingSession.findMany({
      where: { userId, startTime: { gte: oneWeekAgo } },
    }),
    prisma.activityLog.count({
      where: { userId, createdAt: { gte: oneWeekAgo } },
    }),
    prisma.task.findMany({
      where: { assigneeId: userId, updatedAt: { gte: oneWeekAgo } },
    }),
  ])

  const totalSessionHours = sessions.reduce((sum, s) => {
    if (!s.endTime) return sum
    return sum + (s.endTime.getTime() - s.startTime.getTime()) / 3600_000
  }, 0)

  const totalIdleMinutes = sessions.reduce((sum, s) => sum + s.idleTimeMinutes, 0)
  const totalCommands = sessions.reduce((sum, s) => sum + s.commandsRun, 0)
  const anomalies = sessions.filter((s) => s.anomalyDetected).length
  const completedTasks = tasks.filter((t) => t.status === "DONE").length

  // Calculate composite score
  const focusScore = totalSessionHours > 0 ? Math.min(100, (1 - totalIdleMinutes / (totalSessionHours * 60)) * 100) : 50
  const productivityScore = Math.min(100, completedTasks * 20)
  const activityScore = Math.min(100, activities * 2)
  const safetyScore = anomalies === 0 ? 100 : Math.max(0, 100 - anomalies * 25)

  const score = Math.round((focusScore * 0.3 + productivityScore * 0.3 + activityScore * 0.2 + safetyScore * 0.2))

  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F"

  return {
    score,
    grade,
    metrics: {
      focusScore: Math.round(focusScore),
      productivityScore: Math.round(productivityScore),
      activityScore: Math.round(activityScore),
      safetyScore: Math.round(safetyScore),
      totalSessionHours: Math.round(totalSessionHours * 10) / 10,
      totalIdleMinutes,
      totalCommands,
      completedTasks,
    },
  }
}

// ─── Feature 44: Task Deviation Detection ─────────────────

export async function detectTaskDeviation(
  userId: string,
  assignedFiles: string[],
  actualFiles: string[]
): Promise<{
  hasDeviation: boolean
  deviationScore: number
  unauthorizedFiles: string[]
  explanation: string
}> {
  const assignedSet = new Set(assignedFiles.map((f) => f.toLowerCase()))
  const unauthorizedFiles = actualFiles.filter((f) => !assignedSet.has(f.toLowerCase()))

  const deviationScore = actualFiles.length > 0
    ? Math.round((unauthorizedFiles.length / actualFiles.length) * 100)
    : 0

  let explanation: string
  if (unauthorizedFiles.length === 0) {
    explanation = "Developer is working within assigned scope"
  } else if (deviationScore < 30) {
    explanation = "Minor deviation — developer touched a few files outside assignment"
  } else {
    explanation = `Significant deviation — ${unauthorizedFiles.length} files outside assignment scope`
  }

  return {
    hasDeviation: unauthorizedFiles.length > 0,
    deviationScore,
    unauthorizedFiles,
    explanation,
  }
}

// ─── Feature 45: Idle Time Tracking ───────────────────────

export async function getIdleTimeReport(userId: string): Promise<{
  totalIdleMinutes: number
  avgIdlePerSession: number
  longestIdlePeriod: number
  sessions: { date: string; idleMinutes: number; totalMinutes: number }[]
}> {
  const sessions = await prisma.codingSession.findMany({
    where: { userId, endTime: { not: null } },
    orderBy: { startTime: "desc" },
    take: 20,
  })

  const totalIdle = sessions.reduce((sum, s) => sum + s.idleTimeMinutes, 0)
  const avgIdle = sessions.length > 0 ? Math.round(totalIdle / sessions.length) : 0
  const longestIdle = sessions.length > 0 ? Math.max(...sessions.map((s) => s.idleTimeMinutes)) : 0

  return {
    totalIdleMinutes: totalIdle,
    avgIdlePerSession: avgIdle,
    longestIdlePeriod: longestIdle,
    sessions: sessions.map((s) => ({
      date: s.startTime.toISOString().slice(0, 10),
      idleMinutes: s.idleTimeMinutes,
      totalMinutes: s.endTime
        ? Math.round((s.endTime.getTime() - s.startTime.getTime()) / 60_000)
        : 0,
    })),
  }
}

// ─── Feature 46: Context Switching Detection ──────────────

export function detectContextSwitching(
  events: { timestamp: number; file: string; branch?: string }[]
): {
  switchCount: number
  frequency: string
  switches: { from: string; to: string; gap: number }[]
} {
  const switches: { from: string; to: string; gap: number }[] = []

  for (let i = 1; i < events.length; i++) {
    const prev = events[i - 1]
    const curr = events[i]
    const gap = curr.timestamp - prev.timestamp

    // Different file within 30 seconds = context switch
    if (prev.file !== curr.file && gap < 30_000) {
      switches.push({
        from: prev.file,
        to: curr.file,
        gap: Math.round(gap / 1000),
      })
    }
  }

  const perHour = events.length > 0
    ? (switches.length / ((events[events.length - 1].timestamp - events[0].timestamp) / 3600_000)) || 0
    : 0

  let frequency: string
  if (perHour > 20) frequency = "VERY_HIGH"
  else if (perHour > 10) frequency = "HIGH"
  else if (perHour > 5) frequency = "MODERATE"
  else frequency = "LOW"

  return { switchCount: switches.length, frequency, switches: switches.slice(-10) }
}

// ─── Feature 47: Agent Chat Summarization ─────────────────

export async function summarizeAgentChat(
  chatLog: string
): Promise<{ summary: string; keyActions: string[]; concerns: string[] }> {
  if (!isAIAvailable()) {
    return { summary: "AI not configured", keyActions: [], concerns: [] }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `Summarize an AI agent chat log concisely.
Respond ONLY in JSON:
{
  "summary": "2-3 sentence summary of what happened",
  "keyActions": ["list of key actions taken"],
  "concerns": ["any concerning patterns or issues noticed"]
}`,
    },
    {
      role: "user",
      content: `Summarize this agent chat:\n\n${chatLog.slice(0, 4000)}`,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { summary: response.content, keyActions: [], concerns: [] }
  }
}

// ─── Feature 48: Code Intent Recognition ──────────────────

export async function recognizeCodeIntent(
  code: string,
  filename: string
): Promise<{ intent: string; category: string; confidence: number }> {
  if (!isAIAvailable()) {
    return { intent: "Unknown", category: "unknown", confidence: 0 }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `Classify what this code is trying to accomplish.
Respond ONLY in JSON:
{
  "intent": "one sentence description of what the code does",
  "category": "api|ui|auth|database|testing|config|utility|business_logic|integration|security",
  "confidence": 0-100
}`,
    },
    {
      role: "user",
      content: `Classify intent:\n\nFile: ${filename}\n\n\`\`\`\n${code.slice(0, 2000)}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { intent: response.content, category: "unknown", confidence: 0 }
  }
}

// ─── Feature 49: Prompt Engineering Tracking ──────────────

const promptLog: { timestamp: number; userId: string; prompt: string; response: string; quality: number }[] = []

export function trackPrompt(userId: string, prompt: string, response: string, quality: number) {
  promptLog.push({
    timestamp: Date.now(),
    userId,
    prompt: prompt.slice(0, 500),
    response: response.slice(0, 500),
    quality,
  })
  // Keep last 1000 entries in memory
  if (promptLog.length > 1000) promptLog.splice(0, promptLog.length - 1000)
}

export function getPromptMetrics(userId?: string) {
  const filtered = userId ? promptLog.filter((p) => p.userId === userId) : promptLog
  const avgQuality = filtered.length > 0
    ? filtered.reduce((sum, p) => sum + p.quality, 0) / filtered.length
    : 0

  return {
    totalPrompts: filtered.length,
    avgQuality: Math.round(avgQuality * 100) / 100,
    recentPrompts: filtered.slice(-10),
  }
}

// ─── Feature 50: Engineering Health Dashboard ─────────────

export async function getEngineeringHealthDashboard(): Promise<{
  overallScore: number
  grade: string
  dimensions: Record<string, { score: number; status: string }>
  alerts: { type: string; message: string; severity: string }[]
}> {
  const alerts: { type: string; message: string; severity: string }[] = []

  // Gather metrics from across the system
  const [
    totalUsers,
    activeTasks,
    completedTasks,
    reviewTasks,
    recentSessions,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.task.count({ where: { status: { in: ["TODO", "IN_PROGRESS"] } } }),
    prisma.task.count({ where: { status: "DONE" } }),
    prisma.task.count({ where: { status: "REVIEW" } }),
    prisma.codingSession.count({
      where: { startTime: { gte: new Date(Date.now() - 7 * 24 * 3600_000) } },
    }),
    prisma.auditLog.count({
      where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 3600_000) } },
    }),
  ])

  // Calculate dimension scores
  const totalTasks = activeTasks + completedTasks + reviewTasks
  const velocityScore = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 50
  const reviewEfficiency = reviewTasks < 3 ? 90 : reviewTasks < 6 ? 60 : 30
  const teamEngagement = recentSessions > 0 ? Math.min(100, recentSessions * 10) : 20
  const securityPosture = recentAuditLogs > 0 ? 80 : 40 // audit logging is active
  const workloadBalance = activeTasks <= totalUsers * 3 ? 85 : 50

  // Generate alerts
  if (reviewTasks > 5) {
    alerts.push({ type: "BOTTLENECK", message: `${reviewTasks} tasks stuck in review`, severity: "HIGH" })
  }
  if (totalUsers === 0) {
    alerts.push({ type: "TEAM", message: "No team members registered", severity: "CRITICAL" })
  }
  if (recentSessions === 0) {
    alerts.push({ type: "ACTIVITY", message: "No coding sessions this week", severity: "MEDIUM" })
  }

  const dimensions: Record<string, { score: number; status: string }> = {
    velocity: { score: velocityScore, status: velocityScore >= 70 ? "HEALTHY" : "NEEDS_ATTENTION" },
    reviewEfficiency: { score: reviewEfficiency, status: reviewEfficiency >= 70 ? "HEALTHY" : "NEEDS_ATTENTION" },
    teamEngagement: { score: teamEngagement, status: teamEngagement >= 50 ? "HEALTHY" : "LOW" },
    securityPosture: { score: securityPosture, status: securityPosture >= 60 ? "HEALTHY" : "AT_RISK" },
    workloadBalance: { score: workloadBalance, status: workloadBalance >= 60 ? "BALANCED" : "IMBALANCED" },
  }

  const overallScore = Math.round(
    Object.values(dimensions).reduce((sum, d) => sum + d.score, 0) / Object.keys(dimensions).length
  )

  const grade = overallScore >= 90 ? "A+" : overallScore >= 80 ? "A" : overallScore >= 70 ? "B" : overallScore >= 60 ? "C" : "D"

  return { overallScore, grade, dimensions, alerts }
}
