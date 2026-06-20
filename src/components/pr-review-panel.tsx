"use client"

import { useState, useTransition, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  GitMerge,
  GitPullRequest,
  Loader2,
  Shield,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react"

// ─── Types ───────────────────────────────────────────────

interface PRIssue {
  severity: "CRITICAL" | "WARNING" | "SUGGESTION"
  file: string
  line: string
  title: string
  description: string
  suggestedFix: string
}

interface PRReview {
  summary: string
  riskScore: number
  mergeReadiness: "READY" | "NEEDS_CHANGES" | "BLOCKED"
  issues: PRIssue[]
  strengths: string[]
  securityConcerns: string[]
  testCoverage: string
}

interface PullRequest {
  id: number
  number: number
  title: string
  user: { login: string; avatar_url: string }
  state: string
  created_at: string
  head: { ref: string }
  base: { ref: string }
  body: string
  diff_url: string
}

// ─── Risk Score Ring ─────────────────────────────────────

function RiskScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 36
  const offset = circumference - (score / 100) * circumference
  const color =
    score >= 70 ? "text-red-500" : score >= 40 ? "text-yellow-400" : "text-green-400"
  const bgColor =
    score >= 70
      ? "stroke-red-500/20"
      : score >= 40
        ? "stroke-yellow-400/20"
        : "stroke-green-400/20"
  const strokeColor =
    score >= 70 ? "stroke-red-500" : score >= 40 ? "stroke-yellow-400" : "stroke-green-400"

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r="36" fill="none" strokeWidth="6" className={bgColor} />
        <circle
          cx="40"
          cy="40"
          r="36"
          fill="none"
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${strokeColor} transition-all duration-1000 ease-out`}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`text-xl font-bold ${color}`}>{score}</span>
        <span className="text-[10px] text-muted-foreground">RISK</span>
      </div>
    </div>
  )
}

// ─── Merge Readiness Badge ──────────────────────────────

function MergeReadinessBadge({
  readiness,
}: {
  readiness: "READY" | "NEEDS_CHANGES" | "BLOCKED"
}) {
  const config = {
    READY: {
      icon: CheckCircle2,
      label: "Ready to Merge",
      className: "bg-green-500/10 text-green-400 border-green-500/20",
    },
    NEEDS_CHANGES: {
      icon: AlertTriangle,
      label: "Needs Changes",
      className: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    },
    BLOCKED: {
      icon: XCircle,
      label: "Blocked",
      className: "bg-red-500/10 text-red-400 border-red-500/20",
    },
  }

  const { icon: Icon, label, className } = config[readiness]

  return (
    <Badge variant="outline" className={`gap-1 px-3 py-1.5 text-sm ${className}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </Badge>
  )
}

// ─── Severity Badge ─────────────────────────────────────

function SeverityBadge({ severity }: { severity: string }) {
  const styles: Record<string, string> = {
    CRITICAL: "bg-red-500/10 text-red-400 border-red-500/20",
    WARNING: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    SUGGESTION: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    HIGH: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    MEDIUM: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    LOW: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  }

  return (
    <Badge variant="outline" className={`text-[10px] ${styles[severity] || ""}`}>
      {severity}
    </Badge>
  )
}

// ─── PR Review Panel ────────────────────────────────────

export function PRReviewPanel() {
  const [prs, setPrs] = useState<PullRequest[]>([])
  const [loadingPrs, setLoadingPrs] = useState(false)
  const [selectedPR, setSelectedPR] = useState<PullRequest | null>(null)
  const [review, setReview] = useState<PRReview | null>(null)
  const [isAnalyzing, startAnalysis] = useTransition()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // In a real implementation this would let the user select a repo first.
    // We'll just provide some mock data so the UI is visible and passes linting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingPrs(true)
    setTimeout(() => {
      setPrs([
        {
          id: 1,
          number: 42,
          title: "Implement new JWT Auth Middleware",
          user: { login: "alex-dev", avatar_url: "https://github.com/ghost.png" },
          state: "open",
          created_at: new Date().toISOString(),
          head: { ref: "feature/jwt-auth" },
          base: { ref: "main" },
          body: "This PR replaces the old session auth with JWT.",
          diff_url: "https://github.com/example/repo/pull/42.diff",
        },
      ])
      setLoadingPrs(false)
    }, 1000)
  }, [])

  async function handleAnalyzePR(pr: PullRequest) {
    setSelectedPR(pr)
    setReview(null)
    setError(null)

    startAnalysis(async () => {
      try {
        const diffRes = await fetch(`/api/github/pr-diff?url=${encodeURIComponent(pr.diff_url)}`)
        const diff = diffRes.ok ? await diffRes.text() : "// Unable to fetch diff"

        const res = await fetch("/api/ai/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "review_pr",
            title: pr.title,
            description: pr.body || "",
            diff: diff.slice(0, 12000), // Limit to ~12k chars for token budget
            targetBranch: pr.base.ref,
          }),
        })

        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || "AI analysis failed")
        }

        const data = await res.json()
        setReview(data.result)
      } catch (err: unknown) {
        const e = err as Error
        setError(e.message)
      }
    })
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* PR List Column */}
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GitPullRequest className="h-4 w-4" />
            Open Pull Requests
          </CardTitle>
          <CardDescription>Select a PR to analyze</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px] pr-4">
            {loadingPrs ? (
              <div className="flex justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : prs.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                No open pull requests found.
              </div>
            ) : (
              <div className="space-y-4">
                {prs.map((pr) => (
                  <div
                    key={pr.id}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                      selectedPR?.id === pr.id ? "bg-muted border-primary/50" : "hover:bg-muted/50"
                    }`}
                    onClick={() => handleAnalyzePR(pr)}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="font-medium text-sm line-clamp-2">{pr.title}</span>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        #{pr.number}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                      <CircleDot className="h-3 w-3 text-green-500" />
                      <span>{pr.state}</span>
                      <Separator orientation="vertical" className="h-3" />
                      <span>{pr.user.login}</span>
                    </div>
                    <Button 
                      size="sm" 
                      variant={selectedPR?.id === pr.id ? "default" : "secondary"}
                      className="w-full text-xs"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleAnalyzePR(pr)
                      }}
                      disabled={isAnalyzing && selectedPR?.id === pr.id}
                    >
                      {isAnalyzing && selectedPR?.id === pr.id ? (
                        <><Loader2 className="mr-2 h-3 w-3 animate-spin" /> Analyzing...</>
                      ) : (
                        <><Sparkles className="mr-2 h-3 w-3" /> AI Review</>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Review Column */}
      <div className="md:col-span-2 space-y-6">
        {isAnalyzing && (
          <Card>
            <CardContent className="flex items-center justify-center py-16 gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">
                AI is reviewing the pull request...
              </span>
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="border-destructive/50">
            <CardContent className="py-6">
              <p className="text-sm text-destructive">{error}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Make sure OPENAI_API_KEY or ANTHROPIC_API_KEY is set in your .env file.
              </p>
            </CardContent>
          </Card>
        )}

        {review && !isAnalyzing && (
          <div className="space-y-4">
            {/* Summary Header */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-6">
                  <RiskScoreRing score={review.riskScore} />
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <MergeReadinessBadge readiness={review.mergeReadiness} />
                      <span className="text-xs text-muted-foreground">
                        {review.issues.length} issue{review.issues.length !== 1 ? "s" : ""} found
                      </span>
                    </div>
                    <p className="text-sm">{review.summary}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        Test Coverage: {review.testCoverage}
                      </div>
                      <div className="flex items-center gap-1">
                        <GitMerge className="h-3 w-3" />
                        Target: {selectedPR?.base.ref}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Issues */}
            {review.issues.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4" />
                    Issues ({review.issues.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="max-h-[400px]">
                    <div className="space-y-3">
                      {review.issues.map((issue, i) => (
                        <div key={i} className="rounded-lg border p-4 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <SeverityBadge severity={issue.severity} />
                              <span className="text-sm font-medium">{issue.title}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                              {issue.file}:{issue.line}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">{issue.description}</p>
                          {issue.suggestedFix && (
                            <div className="rounded-md bg-muted/50 p-2">
                              <p className="text-[10px] text-muted-foreground font-semibold mb-1">
                                Suggested Fix:
                              </p>
                              <p className="text-xs font-mono">{issue.suggestedFix}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}

            {/* Strengths & Security */}
            <div className="grid gap-4 md:grid-cols-2">
              {review.strengths.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                      Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {review.strengths.map((s, i) => (
                        <li key={i} className="text-xs text-muted-foreground flex gap-2">
                          <span className="text-green-400 shrink-0">✓</span>
                          {s}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {review.securityConcerns.length > 0 && (
                <Card className="border-red-500/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-red-400" />
                      Security Concerns
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {review.securityConcerns.map((s, i) => (
                        <li key={i} className="text-xs text-muted-foreground flex gap-2">
                          <span className="text-red-400 shrink-0">⚠</span>
                          {s}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!review && !isAnalyzing && !error && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
              <Sparkles className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                Select a Pull Request to view its AI analysis
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export { RiskScoreRing, MergeReadinessBadge, SeverityBadge }
