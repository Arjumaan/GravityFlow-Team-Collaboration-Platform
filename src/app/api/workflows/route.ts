/**
 * Workflow Automation API — Features 31-40
 * GET: List workflows, reminders, deployment readiness
 * POST: Create workflow, run actions (branch, label, changelog, sprint plan)
 */

import { NextRequest, NextResponse } from "next/server"
import {
  createBranchForTask,
  smartLabelPR,
  assignReviewer,
  sendWebhookNotification,
  getUpcomingDeadlines,
  predictDeadlineRisk,
  suggestSprintPlan,
  generateChangelog,
  checkDeploymentReadiness,
  analyzeRollbackRisk,
  createWorkflow,
  getWorkflows,
  toggleWorkflow,
} from "@/lib/workflow-engine"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get("type")

  try {
    switch (type) {
      case "reminders":
        return NextResponse.json(await getUpcomingDeadlines())

      case "deploy-check":
        return NextResponse.json(await checkDeploymentReadiness())

      case "workflows":
        return NextResponse.json(await getWorkflows(searchParams.get("projectId") || undefined))

      default:
        // Return overview
        const [reminders, deployCheck, workflows] = await Promise.all([
          getUpcomingDeadlines(),
          checkDeploymentReadiness(),
          getWorkflows(),
        ])
        return NextResponse.json({ reminders, deployCheck, workflows })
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
      // Feature 31: Auto Branch
      case "create_branch": {
        const { token, owner, repo, taskTitle, baseBranch } = body
        const result = await createBranchForTask(token, owner, repo, taskTitle, baseBranch)
        return NextResponse.json(result)
      }

      // Feature 32: Smart Labels
      case "smart_label": {
        const { diff, title } = body
        const result = await smartLabelPR(diff, title)
        return NextResponse.json(result)
      }

      // Feature 33: Auto Reviewer
      case "assign_reviewer": {
        const result = await assignReviewer(body.modifiedFiles || [])
        return NextResponse.json(result)
      }

      // Feature 34: Slack/Teams Notification
      case "notify": {
        const { webhookUrl, title, message, color, url } = body
        const result = await sendWebhookNotification(webhookUrl, { title, body: message, color, url })
        return NextResponse.json(result)
      }

      // Feature 36: Deadline Risk
      case "deadline_risk": {
        const result = await predictDeadlineRisk(body.taskId)
        return NextResponse.json(result)
      }

      // Feature 37: Sprint Planning
      case "sprint_plan": {
        const result = await suggestSprintPlan(body.tasks, body.teamSize, body.sprintDays)
        return NextResponse.json(result)
      }

      // Feature 38: Changelog
      case "changelog": {
        const result = await generateChangelog(body.commits)
        return NextResponse.json(result)
      }

      // Feature 40: Rollback Risk
      case "rollback_risk": {
        const result = await analyzeRollbackRisk(body.diff, body.commitCount)
        return NextResponse.json(result)
      }

      // Workflow CRUD
      case "create_workflow": {
        const wf = await createWorkflow(body.workflow)
        return NextResponse.json({ success: true, workflow: wf })
      }

      case "toggle_workflow": {
        const wf = await toggleWorkflow(body.id, body.isActive)
        return NextResponse.json({ success: true, workflow: wf })
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        )
    }
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
