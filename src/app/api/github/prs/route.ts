import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getGithubPullRequests } from "@/lib/github"

/**
 * GET /api/github/prs?owner=owner&repo=repo
 * Returns open PRs for a repository.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const owner = req.nextUrl.searchParams.get("owner")
    const repo = req.nextUrl.searchParams.get("repo")

    if (!owner || !repo) {
      return NextResponse.json({ error: "Missing owner or repo" }, { status: 400 })
    }

    const prs = await getGithubPullRequests(session.user.id, owner, repo)
    return NextResponse.json(prs)
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to fetch PRs" },
      { status: 500 }
    )
  }
}
