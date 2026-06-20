import { prisma } from "@/lib/prisma"

export async function getGithubToken(userId: string) {
  const account = await prisma.account.findFirst({
    where: {
      userId: userId,
      provider: "github",
    },
  })
  return account?.access_token
}

export async function getGithubRepos(userId: string) {
  const token = await getGithubToken(userId)
  if (!token) throw new Error("No GitHub token found for user")

  const res = await fetch("https://api.github.com/user/repos?sort=updated&per_page=10", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
    },
  })

  if (!res.ok) throw new Error("Failed to fetch repos")
  return res.json()
}

export async function getGithubPullRequests(userId: string, owner: string, repo: string) {
  const token = await getGithubToken(userId)
  if (!token) throw new Error("No GitHub token found for user")

  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls?state=open`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
    },
  })

  if (!res.ok) throw new Error("Failed to fetch PRs")
  return res.json()
}
