import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getGithubRepos } from "@/lib/github"

/**
 * GET /api/github/repos
 * Returns the authenticated user's GitHub repositories.
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const repos = await getGithubRepos(session.user.id)
    return NextResponse.json(repos)
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to fetch repos" },
      { status: 500 }
    )
  }
}
