/**
 * GravityFlow — Analytics Computation Engine
 * Features: 11-20 (Productivity, Code Churn, Merge Delay, PR Review Time,
 *           Tech Debt, Sprint Perf, Bottleneck, Workload, Skills, Burnout)
 */

import { prisma } from "@/lib/prisma"
import { chat, isAIAvailable, AIChatMessage } from "@/lib/ai"

// ─── Feature 11: Developer Productivity Scoring ───────────

export async function calculateProductivity(userId: string): Promise<{
  score: number
  breakdown: Record<string, number>
}> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600_000)

  const [tasksCompleted, activityCount] = await Promise.all([
    prisma.task.count({
      where: { assigneeId: userId, status: "DONE", updatedAt: { gte: sevenDaysAgo } },
    }),
    prisma.activityLog.count({
      where: { userId, createdAt: { gte: sevenDaysAgo } },
    }),
  ])

  // Weighted scoring: tasks are worth more than raw activity
  const taskScore = Math.min(tasksCompleted * 15, 50) // max 50 from tasks
  const activityScore = Math.min(activityCount * 2, 30) // max 30 from activity
  const consistencyBonus = activityCount > 10 ? 20 : activityCount > 5 ? 10 : 0

  const score = Math.min(taskScore + activityScore + consistencyBonus, 100)

  return {
    score,
    breakdown: {
      tasksCompleted,
      activityCount,
      taskScore,
      activityScore,
      consistencyBonus,
    },
  }
}

// ─── Feature 12: Code Churn Tracking ──────────────────────

export async function calculateCodeChurn(
  token: string,
  owner: string,
  repo: string
): Promise<{
  totalAdditions: number
  totalDeletions: number
  churnPercentage: number
  weeklyData: { week: string; additions: number; deletions: number }[]
}> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/stats/code_frequency`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    )

    if (!res.ok) {
      return { totalAdditions: 0, totalDeletions: 0, churnPercentage: 0, weeklyData: [] }
    }

    const data = await res.json()
    if (!Array.isArray(data)) {
      return { totalAdditions: 0, totalDeletions: 0, churnPercentage: 0, weeklyData: [] }
    }

    // Take last 8 weeks
    const recent = data.slice(-8)
    let totalAdd = 0
    let totalDel = 0
    const weeklyData = recent.map((w: number[]) => {
      totalAdd += w[1]
      totalDel += Math.abs(w[2])
      return {
        week: new Date(w[0] * 1000).toISOString().slice(0, 10),
        additions: w[1],
        deletions: Math.abs(w[2]),
      }
    })

    const total = totalAdd + totalDel
    const churnPercentage = total > 0 ? (totalDel / total) * 100 : 0

    return { totalAdditions: totalAdd, totalDeletions: totalDel, churnPercentage, weeklyData }
  } catch {
    return { totalAdditions: 0, totalDeletions: 0, churnPercentage: 0, weeklyData: [] }
  }
}

// ─── Feature 13 & 14: Merge Delay & PR Review Time ────────

export async function calculatePRMetrics(
  token: string,
  owner: string,
  repo: string
): Promise<{
  avgMergeDelayHours: number
  avgReviewTimeHours: number
  openPRCount: number
  stalePRCount: number
  prData: { number: number; title: string; ageHours: number; reviewCount: number }[]
}> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/pulls?state=all&per_page=20`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    )

    if (!res.ok) {
      return { avgMergeDelayHours: 0, avgReviewTimeHours: 0, openPRCount: 0, stalePRCount: 0, prData: [] }
    }

    const prs = await res.json()
    if (!Array.isArray(prs)) {
      return { avgMergeDelayHours: 0, avgReviewTimeHours: 0, openPRCount: 0, stalePRCount: 0, prData: [] }
    }

    let totalMergeDelay = 0
    let mergedCount = 0
    let openCount = 0
    let staleCount = 0
    const twoDaysAgo = Date.now() - 48 * 3600_000

    interface PRItem {
      number: number
      title: string
      created_at: string
      merged_at: string | null
      state: string
    }

    const prData = prs.map((pr: PRItem) => {
      const created = new Date(pr.created_at).getTime()
      const now = Date.now()
      const ageHours = Math.round((now - created) / 3600_000)

      if (pr.merged_at) {
        const merged = new Date(pr.merged_at).getTime()
        totalMergeDelay += merged - created
        mergedCount++
      }

      if (pr.state === "open") {
        openCount++
        if (created < twoDaysAgo) staleCount++
      }

      return { number: pr.number, title: pr.title, ageHours, reviewCount: 0 }
    })

    const avgMergeDelayHours = mergedCount > 0
      ? Math.round(totalMergeDelay / mergedCount / 3600_000)
      : 0

    return {
      avgMergeDelayHours,
      avgReviewTimeHours: Math.round(avgMergeDelayHours * 0.6), // estimate
      openPRCount: openCount,
      stalePRCount: staleCount,
      prData,
    }
  } catch {
    return { avgMergeDelayHours: 0, avgReviewTimeHours: 0, openPRCount: 0, stalePRCount: 0, prData: [] }
  }
}

// ─── Feature 15: AI-Estimated Technical Debt ──────────────

export async function estimateTechDebt(code: string, filename: string): Promise<{
  score: number
  level: string
  issues: { type: string; description: string; severity: string }[]
}> {
  if (!isAIAvailable()) {
    return { score: 0, level: "UNKNOWN", issues: [] }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a technical debt analyzer. Evaluate code quality and estimate debt.
Respond ONLY in valid JSON:
{
  "score": 0-100 (0=pristine, 100=severe debt),
  "level": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "issues": [
    { "type": "dead_code|complexity|duplication|naming|coupling|missing_tests|magic_numbers|poor_abstraction", "description": "...", "severity": "LOW|MEDIUM|HIGH" }
  ]
}`,
    },
    {
      role: "user",
      content: `Analyze technical debt in:\n\nFile: ${filename}\n\n\`\`\`\n${code}\n\`\`\``,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { score: 0, level: "UNKNOWN", issues: [] }
  }
}

// ─── Feature 16: Sprint Performance Tracking ──────────────

export async function getSprintPerformance(sprintDays = 14) {
  const sprintStart = new Date(Date.now() - sprintDays * 24 * 3600_000)

  const [totalTasks, completedTasks, inProgressTasks, reviewTasks] = await Promise.all([
    prisma.task.count({ where: { createdAt: { gte: sprintStart } } }),
    prisma.task.count({ where: { status: "DONE", updatedAt: { gte: sprintStart } } }),
    prisma.task.count({ where: { status: "IN_PROGRESS" } }),
    prisma.task.count({ where: { status: "REVIEW" } }),
  ])

  const velocity = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  return {
    sprintDays,
    totalTasks,
    completedTasks,
    inProgressTasks,
    reviewTasks,
    velocity,
    onTrack: velocity >= 60,
  }
}

// ─── Feature 17: Bottleneck Detection ─────────────────────

export async function detectBottlenecks() {
  const tasks = await prisma.task.findMany({
    include: { assignee: true },
    where: { status: { in: ["IN_PROGRESS", "REVIEW"] } },
  })

  const bottlenecks: { type: string; description: string; severity: string; taskId?: string }[] = []

  // Tasks stuck in review for too long
  const twoDaysAgo = new Date(Date.now() - 48 * 3600_000)
  const staleReviews = tasks.filter((t) => t.status === "REVIEW" && t.updatedAt < twoDaysAgo)
  for (const task of staleReviews) {
    bottlenecks.push({
      type: "STALE_REVIEW",
      description: `Task "${task.title}" has been in review for ${Math.round(
        (Date.now() - task.updatedAt.getTime()) / 3600_000
      )} hours`,
      severity: "HIGH",
      taskId: task.id,
    })
  }

  // Developer overload
  const assigneeCounts: Record<string, number> = {}
  for (const task of tasks) {
    if (task.assigneeId) {
      assigneeCounts[task.assigneeId] = (assigneeCounts[task.assigneeId] || 0) + 1
    }
  }

  for (const [userId, count] of Object.entries(assigneeCounts)) {
    if (count >= 5) {
      const user = tasks.find((t) => t.assigneeId === userId)?.assignee
      bottlenecks.push({
        type: "OVERLOADED_DEVELOPER",
        description: `${user?.name || userId} has ${count} active tasks`,
        severity: count >= 8 ? "CRITICAL" : "HIGH",
      })
    }
  }

  // Unassigned tasks
  const unassigned = tasks.filter((t) => !t.assigneeId)
  if (unassigned.length > 0) {
    bottlenecks.push({
      type: "UNASSIGNED_TASKS",
      description: `${unassigned.length} active tasks have no assignee`,
      severity: "MEDIUM",
    })
  }

  return { bottlenecks, totalActive: tasks.length }
}

// ─── Feature 18: Workload Balancing AI ────────────────────

export async function analyzeWorkloadBalance() {
  const users = await prisma.user.findMany({
    include: {
      tasks: { where: { status: { in: ["TODO", "IN_PROGRESS", "REVIEW"] } } },
    },
  })

  const distribution = users.map((u) => ({
    userId: u.id,
    name: u.name || u.email || "Unknown",
    role: u.role,
    activeTasks: u.tasks.length,
    todoCount: u.tasks.filter((t) => t.status === "TODO").length,
    inProgressCount: u.tasks.filter((t) => t.status === "IN_PROGRESS").length,
    reviewCount: u.tasks.filter((t) => t.status === "REVIEW").length,
  }))

  const avgLoad = distribution.length > 0
    ? distribution.reduce((sum, d) => sum + d.activeTasks, 0) / distribution.length
    : 0

  const imbalanced = distribution.filter(
    (d) => Math.abs(d.activeTasks - avgLoad) > 2
  )

  return {
    distribution,
    averageLoad: Math.round(avgLoad * 10) / 10,
    imbalancedMembers: imbalanced,
    isBalanced: imbalanced.length === 0,
  }
}

// ─── Feature 19: Skill Mapping Per Developer ──────────────

export async function mapDeveloperSkills(
  token: string,
  owner: string,
  repo: string
) {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/stats/contributors`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    )

    if (!res.ok) return []

    const contributors = await res.json()
    if (!Array.isArray(contributors)) return []

    interface ContribItem {
      author: { login: string; avatar_url: string }
      total: number
      weeks: { w: number; a: number; d: number; c: number }[]
    }

    return contributors.map((c: ContribItem) => ({
      login: c.author.login,
      avatar: c.author.avatar_url,
      totalCommits: c.total,
      recentActivity: c.weeks.slice(-4).reduce((sum: number, w: { c: number }) => sum + w.c, 0),
    }))
  } catch {
    return []
  }
}

// ─── Feature 20: Burnout Detection Signals ────────────────

export async function detectBurnoutRisk(userId: string): Promise<{
  riskLevel: string
  score: number
  signals: string[]
}> {
  const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 3600_000)
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 3600_000)

  const [recentActivity, olderActivity, activeTasks, sessions] = await Promise.all([
    prisma.activityLog.count({
      where: { userId, createdAt: { gte: oneWeekAgo } },
    }),
    prisma.activityLog.count({
      where: { userId, createdAt: { gte: twoWeeksAgo, lte: oneWeekAgo } },
    }),
    prisma.task.count({
      where: { assigneeId: userId, status: { in: ["IN_PROGRESS", "REVIEW"] } },
    }),
    prisma.codingSession.findMany({
      where: { userId, startTime: { gte: oneWeekAgo } },
    }),
  ])

  const signals: string[] = []
  let score = 0

  // Declining activity
  if (olderActivity > 0 && recentActivity < olderActivity * 0.5) {
    score += 25
    signals.push("Activity dropped >50% vs previous week")
  }

  // Too many active tasks
  if (activeTasks >= 6) {
    score += 20
    signals.push(`${activeTasks} active tasks (overloaded)`)
  }

  // Long coding sessions (>8 hours)
  const longSessions = sessions.filter(
    (s) => s.endTime && (s.endTime.getTime() - s.startTime.getTime()) > 8 * 3600_000
  )
  if (longSessions.length >= 3) {
    score += 20
    signals.push(`${longSessions.length} sessions exceeding 8 hours this week`)
  }

  // High idle time
  const totalIdle = sessions.reduce((sum, s) => sum + s.idleTimeMinutes, 0)
  if (totalIdle > 120) {
    score += 15
    signals.push(`${totalIdle} minutes idle time (possible disengagement)`)
  }

  // Late night work
  const lateNightSessions = sessions.filter((s) => {
    const hour = s.startTime.getUTCHours()
    return hour >= 22 || hour < 5
  })
  if (lateNightSessions.length >= 2) {
    score += 20
    signals.push(`${lateNightSessions.length} late-night sessions detected`)
  }

  const riskLevel = score >= 70 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW"

  return { riskLevel, score: Math.min(score, 100), signals }
}

// ─── Persist Metrics Snapshot ─────────────────────────────

export async function recordDeveloperMetrics(userId: string) {
  const productivity = await calculateProductivity(userId)
  const burnout = await detectBurnoutRisk(userId)

  return prisma.developerMetric.create({
    data: {
      userId,
      productivity: productivity.score,
      codeChurn: 0, // requires GitHub token, computed separately
      prReviewTimeAvg: 0, // requires GitHub token
      techDebtScore: 0, // requires code context
      burnoutRisk: burnout.riskLevel,
    },
  })
}
