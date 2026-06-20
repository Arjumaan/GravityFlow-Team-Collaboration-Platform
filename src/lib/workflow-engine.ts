/**
 * GravityFlow — Workflow Automation Engine
 * Features: 31-40 (Auto Branch, Smart Labels, Auto Reviewer, Slack/Teams,
 *           Smart Reminders, Deadline Risk, Sprint Planning, Changelog, Deploy Check, Rollback)
 */

import { prisma } from "@/lib/prisma"
import { chat, isAIAvailable, AIChatMessage } from "@/lib/ai"

// ─── Feature 31: Auto Branch Creation Per Task ────────────

export async function createBranchForTask(
  token: string,
  owner: string,
  repo: string,
  taskTitle: string,
  baseBranch = "main"
): Promise<{ success: boolean; branchName: string; error?: string }> {
  const branchName = `task/${taskTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 50)}`

  try {
    // Get base branch SHA
    const refRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/refs/heads/${baseBranch}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    )

    if (!refRes.ok) return { success: false, branchName, error: "Base branch not found" }
    const refData = await refRes.json()
    const sha = refData.object.sha

    // Create new branch
    const createRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/refs`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github.v3+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ref: `refs/heads/${branchName}`,
          sha,
        }),
      }
    )

    if (!createRes.ok) {
      const err = await createRes.json()
      return { success: false, branchName, error: err.message || "Failed to create branch" }
    }

    return { success: true, branchName }
  } catch (error: unknown) {
    return { success: false, branchName, error: (error as Error).message }
  }
}

// ─── Feature 32: Smart PR Labeling ────────────────────────

export async function smartLabelPR(
  diff: string,
  title: string
): Promise<{ labels: string[]; reasoning: string }> {
  if (!isAIAvailable()) {
    // Fallback: simple heuristic labeling
    const labels: string[] = []
    const diffLower = diff.toLowerCase()
    if (diffLower.includes("test") || diffLower.includes("spec")) labels.push("tests")
    if (diffLower.includes("fix") || title.toLowerCase().includes("fix")) labels.push("bug-fix")
    if (diffLower.includes("feat") || title.toLowerCase().includes("feat")) labels.push("feature")
    if (diffLower.includes("docs") || diffLower.includes("readme")) labels.push("documentation")
    if (diffLower.includes("security") || diffLower.includes("auth")) labels.push("security")
    if (diffLower.includes(".css") || diffLower.includes("style")) labels.push("ui")
    if (labels.length === 0) labels.push("chore")
    return { labels, reasoning: "Heuristic-based labeling" }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `Categorize this PR. Respond ONLY in JSON:
{ "labels": ["bug-fix", "feature", "refactor", "tests", "documentation", "security", "performance", "ui", "breaking-change", "chore"], "reasoning": "brief explanation" }
Only include applicable labels.`,
    },
    {
      role: "user",
      content: `PR Title: ${title}\n\nDiff (first 2000 chars):\n${diff.slice(0, 2000)}`,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { labels: ["chore"], reasoning: response.content }
  }
}

// ─── Feature 33: Auto Reviewer Assignment ─────────────────

export async function assignReviewer(
  modifiedFiles: string[]
): Promise<{ assignee: { userId: string; name: string; reason: string } | null }> {
  // Get all team members
  const members = await prisma.user.findMany()

  if (members.length === 0) return { assignee: null }

  // Simple round-robin with file-type matching
  // In production: would use git blame + activity history
  const fileTypes = modifiedFiles.map((f) => f.split(".").pop() || "")
  const hasBackend = fileTypes.some((t) => ["ts", "js", "py", "go"].includes(t))
  const hasFrontend = fileTypes.some((t) => ["tsx", "jsx", "css", "html"].includes(t))

  // Prefer LEADER role for reviews, then MEMBER
  const leaders = members.filter((m) => m.role === "LEADER")
  const reviewer = leaders.length > 0 ? leaders[0] : members[0]

  return {
    assignee: {
      userId: reviewer.id,
      name: reviewer.name || reviewer.email || "Unknown",
      reason: hasBackend && hasFrontend
        ? "Full-stack changes — assigned to team lead"
        : hasBackend
        ? "Backend changes detected"
        : "Frontend changes detected",
    },
  }
}

// ─── Feature 34: Slack/Teams Integration ──────────────────

export async function sendWebhookNotification(
  webhookUrl: string,
  message: {
    title: string
    body: string
    color?: string
    url?: string
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    // Detect if it's Slack or Teams based on URL
    const isSlack = webhookUrl.includes("hooks.slack.com")
    const isTeams = webhookUrl.includes("webhook.office.com")

    let payload: Record<string, unknown>

    if (isSlack) {
      payload = {
        blocks: [
          {
            type: "header",
            text: { type: "plain_text", text: message.title },
          },
          {
            type: "section",
            text: { type: "mrkdwn", text: message.body },
          },
          ...(message.url
            ? [
                {
                  type: "actions",
                  elements: [
                    {
                      type: "button",
                      text: { type: "plain_text", text: "View in GravityFlow" },
                      url: message.url,
                    },
                  ],
                },
              ]
            : []),
        ],
      }
    } else if (isTeams) {
      payload = {
        "@type": "MessageCard",
        themeColor: message.color || "0076D7",
        summary: message.title,
        sections: [
          {
            activityTitle: message.title,
            text: message.body,
          },
        ],
        potentialAction: message.url
          ? [
              {
                "@type": "OpenUri",
                name: "View in GravityFlow",
                targets: [{ os: "default", uri: message.url }],
              },
            ]
          : [],
      }
    } else {
      // Generic webhook
      payload = { title: message.title, body: message.body, url: message.url }
    }

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })

    return { success: res.ok }
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message }
  }
}

// ─── Feature 35: Smart Reminders ──────────────────────────

export async function getUpcomingDeadlines() {
  const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 3600_000)

  // Get tasks that are still in progress
  const activeTasks = await prisma.task.findMany({
    where: {
      status: { in: ["TODO", "IN_PROGRESS", "REVIEW"] },
    },
    include: { assignee: true },
    orderBy: { updatedAt: "asc" },
  })

  const reminders = activeTasks.map((task) => {
    const ageHours = Math.round((Date.now() - task.createdAt.getTime()) / 3600_000)
    const isStale = ageHours > 72 // more than 3 days old

    return {
      taskId: task.id,
      title: task.title,
      status: task.status,
      assignee: task.assignee?.name || "Unassigned",
      ageHours,
      isStale,
      priority: task.priority,
      reminderType: isStale
        ? task.status === "REVIEW"
          ? "REVIEW_OVERDUE"
          : "TASK_STALE"
        : "ON_TRACK",
    }
  })

  return {
    reminders: reminders.filter((r) => r.isStale),
    totalActive: activeTasks.length,
    staleCount: reminders.filter((r) => r.isStale).length,
  }
}

// ─── Feature 36: Deadline Risk Prediction ─────────────────

export async function predictDeadlineRisk(
  taskId: string
): Promise<{
  completionProbability: number
  estimatedDaysRemaining: number
  riskFactors: string[]
}> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { assignee: true },
  })

  if (!task) {
    return { completionProbability: 0, estimatedDaysRemaining: 0, riskFactors: ["Task not found"] }
  }

  const riskFactors: string[] = []
  let probability = 80 // start optimistic

  // Task age
  const ageDays = (Date.now() - task.createdAt.getTime()) / (24 * 3600_000)
  if (ageDays > 7) {
    probability -= 15
    riskFactors.push(`Task is ${Math.round(ageDays)} days old`)
  }

  // No assignee
  if (!task.assigneeId) {
    probability -= 20
    riskFactors.push("No developer assigned")
  }

  // Still in TODO
  if (task.status === "TODO") {
    probability -= 15
    riskFactors.push("Work hasn't started yet")
  }

  // Critical priority with slow progress
  if (task.priority === "CRITICAL" && task.status !== "REVIEW") {
    probability -= 10
    riskFactors.push("Critical priority task not yet in review")
  }

  // Check assignee workload
  if (task.assigneeId) {
    const assigneeTasks = await prisma.task.count({
      where: {
        assigneeId: task.assigneeId,
        status: { in: ["IN_PROGRESS", "REVIEW"] },
      },
    })
    if (assigneeTasks > 3) {
      probability -= 10
      riskFactors.push(`Assignee has ${assigneeTasks} active tasks`)
    }
  }

  return {
    completionProbability: Math.max(probability, 5),
    estimatedDaysRemaining: Math.ceil(ageDays * 0.5 + 2),
    riskFactors,
  }
}

// ─── Feature 37: AI Sprint Planning Assistant ─────────────

export async function suggestSprintPlan(
  availableTasks: { id: string; title: string; priority: string; status: string }[],
  teamSize: number,
  sprintDays = 14
): Promise<{
  plan: { taskId: string; title: string; suggestedAssignee: string; reason: string }[]
  capacityWarning: string | null
}> {
  if (!isAIAvailable()) {
    // Simple heuristic: prioritize by priority
    const sorted = [...availableTasks].sort((a, b) => {
      const order: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }
      return (order[a.priority] || 99) - (order[b.priority] || 99)
    })
    const capacity = teamSize * Math.floor(sprintDays / 2) // rough estimate
    return {
      plan: sorted.slice(0, capacity).map((t, i) => ({
        taskId: t.id,
        title: t.title,
        suggestedAssignee: `Developer ${(i % teamSize) + 1}`,
        reason: `Priority: ${t.priority}`,
      })),
      capacityWarning: sorted.length > capacity
        ? `${sorted.length - capacity} tasks won't fit in this sprint`
        : null,
    }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `You are a sprint planning assistant. Plan a ${sprintDays}-day sprint for ${teamSize} developers.
Respond ONLY in valid JSON:
{
  "plan": [
    { "taskId": "...", "title": "...", "suggestedAssignee": "Developer N", "reason": "why this task in this sprint" }
  ],
  "capacityWarning": "warning if overloaded, or null"
}`,
    },
    {
      role: "user",
      content: `Plan sprint with these tasks:\n${JSON.stringify(availableTasks, null, 2)}`,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { plan: [], capacityWarning: response.content }
  }
}

// ─── Feature 38: Auto Changelog Generation ────────────────

export async function generateChangelog(
  commits: { message: string; author: string; date: string }[]
): Promise<{
  changelog: string
  categories: Record<string, string[]>
}> {
  if (!isAIAvailable()) {
    // Heuristic categorization
    const categories: Record<string, string[]> = {
      features: [],
      fixes: [],
      other: [],
    }
    for (const c of commits) {
      if (c.message.toLowerCase().startsWith("feat")) {
        categories.features.push(c.message)
      } else if (c.message.toLowerCase().startsWith("fix")) {
        categories.fixes.push(c.message)
      } else {
        categories.other.push(c.message)
      }
    }

    let changelog = "# Changelog\n\n"
    if (categories.features.length) {
      changelog += "## ✨ Features\n" + categories.features.map((m) => `- ${m}`).join("\n") + "\n\n"
    }
    if (categories.fixes.length) {
      changelog += "## 🐛 Bug Fixes\n" + categories.fixes.map((m) => `- ${m}`).join("\n") + "\n\n"
    }
    if (categories.other.length) {
      changelog += "## 📝 Other\n" + categories.other.map((m) => `- ${m}`).join("\n") + "\n\n"
    }

    return { changelog, categories }
  }

  const messages: AIChatMessage[] = [
    {
      role: "system",
      content: `Generate a professional changelog. Respond ONLY in JSON:
{
  "changelog": "full markdown changelog",
  "categories": { "features": [...], "fixes": [...], "improvements": [...], "breaking": [...] }
}`,
    },
    {
      role: "user",
      content: `Generate changelog from:\n${JSON.stringify(commits, null, 2)}`,
    },
  ]

  const response = await chat(messages)
  try {
    return JSON.parse(response.content)
  } catch {
    return { changelog: response.content, categories: {} }
  }
}

// ─── Feature 39: Deployment Readiness Check ───────────────

export async function checkDeploymentReadiness(): Promise<{
  ready: boolean
  checks: { name: string; passed: boolean; details: string }[]
  score: number
}> {
  const checks: { name: string; passed: boolean; details: string }[] = []

  // Check 1: No critical tasks in progress
  const criticalInProgress = await prisma.task.count({
    where: { priority: "CRITICAL", status: { in: ["TODO", "IN_PROGRESS"] } },
  })
  checks.push({
    name: "No critical tasks pending",
    passed: criticalInProgress === 0,
    details: criticalInProgress > 0 ? `${criticalInProgress} critical tasks still pending` : "All clear",
  })

  // Check 2: No tasks stuck in review
  const staleReviews = await prisma.task.count({
    where: {
      status: "REVIEW",
      updatedAt: { lte: new Date(Date.now() - 48 * 3600_000) },
    },
  })
  checks.push({
    name: "No stale code reviews",
    passed: staleReviews === 0,
    details: staleReviews > 0 ? `${staleReviews} reviews older than 48 hours` : "All reviews current",
  })

  // Check 3: Security scan clean
  const recentScans = await prisma.aIScanResult.findMany({
    where: { scannedAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
    orderBy: { scannedAt: "desc" },
    take: 5,
  })
  const hasHighRisk = recentScans.some((s) => s.riskScore > 70)
  checks.push({
    name: "Security scan passed",
    passed: !hasHighRisk,
    details: hasHighRisk ? "High-risk scan results detected" : "Recent scans are clean",
  })

  // Check 4: All high-priority tasks complete
  const highPriorityPending = await prisma.task.count({
    where: { priority: { in: ["HIGH", "CRITICAL"] }, status: { not: "DONE" } },
  })
  checks.push({
    name: "High-priority tasks complete",
    passed: highPriorityPending === 0,
    details: highPriorityPending > 0 ? `${highPriorityPending} high-priority tasks pending` : "All complete",
  })

  const passedCount = checks.filter((c) => c.passed).length
  const score = Math.round((passedCount / checks.length) * 100)

  return {
    ready: score >= 75,
    checks,
    score,
  }
}

// ─── Feature 40: Rollback Risk Analysis ───────────────────

export async function analyzeRollbackRisk(
  diff: string,
  commitCount: number
): Promise<{
  riskLevel: string
  score: number
  concerns: string[]
  safeToRollback: boolean
}> {
  const concerns: string[] = []
  let score = 20 // base risk

  // More commits = higher risk
  if (commitCount > 10) {
    score += 20
    concerns.push(`${commitCount} commits to revert — high complexity`)
  } else if (commitCount > 5) {
    score += 10
    concerns.push(`${commitCount} commits to revert`)
  }

  // Database migrations in diff
  if (diff.includes("migration") || diff.includes("ALTER TABLE") || diff.includes("prisma migrate")) {
    score += 30
    concerns.push("Database migrations detected — rollback may cause data loss")
  }

  // API changes
  if (diff.includes("route.ts") || diff.includes("api/")) {
    score += 15
    concerns.push("API route changes — clients may break on rollback")
  }

  // Environment variable changes
  if (diff.includes("process.env") || diff.includes(".env")) {
    score += 10
    concerns.push("Environment variable changes detected")
  }

  const riskLevel = score >= 70 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW"

  return {
    riskLevel,
    score: Math.min(score, 100),
    concerns,
    safeToRollback: score < 50,
  }
}

// ─── Workflow Automation CRUD ─────────────────────────────

export async function createWorkflow(data: {
  projectId: string
  triggerEvent: string
  actionType: string
  actionPayload: Record<string, unknown>
}) {
  return prisma.workflowAutomation.create({ data: { ...data, actionPayload: data.actionPayload } })
}

export async function getWorkflows(projectId?: string) {
  return prisma.workflowAutomation.findMany({
    where: projectId ? { projectId } : {},
    orderBy: { createdAt: "desc" },
  })
}

export async function toggleWorkflow(id: string, isActive: boolean) {
  return prisma.workflowAutomation.update({
    where: { id },
    data: { isActive },
  })
}
