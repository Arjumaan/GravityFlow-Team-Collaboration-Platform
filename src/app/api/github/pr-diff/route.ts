import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getGithubToken } from "@/lib/github"

/**
 * Proxy endpoint to fetch a GitHub PR diff.
 * This avoids CORS issues when fetching diffs from the client.
 * 
 * GET /api/github/pr-diff?url=<diff_url>
 */
export async function GET(req: NextRequest) {
  try {
    const url = req.nextUrl.searchParams.get("url")
    if (!url) {
      return NextResponse.json({ error: "Missing url parameter" }, { status: 400 })
    }

    // Try to get an auth token for authenticated requests (higher rate limits)
    const session = await getServerSession(authOptions)
    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3.diff",
    }

    if (session?.user?.id) {
      const token = await getGithubToken(session.user.id)
      if (token) {
        headers["Authorization"] = `Bearer ${token}`
      }
    }

    const res = await fetch(url, { headers })

    if (!res.ok) {
      return new NextResponse(`Failed to fetch diff: ${res.status}`, { status: res.status })
    }

    const diff = await res.text()
    return new NextResponse(diff, {
      headers: { "Content-Type": "text/plain" },
    })
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
