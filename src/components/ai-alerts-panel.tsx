"use client"

import { useEffect, useState, useTransition } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  XCircle,
  Zap,
  Shield,
} from "lucide-react"
import { SeverityBadge } from "@/components/pr-review-panel"

// ─── Types ───────────────────────────────────────────────

interface AIAlert {
  id: string
  severity: "CRITICAL" | "WARNING" | "INFO"
  title: string
  description: string
  suggestion?: string
  timestamp: string
  source: "conflict" | "security" | "quality"
}

// ─── Alert Icon ──────────────────────────────────────────

function AlertIcon({ severity }: { severity: string }) {
  switch (severity) {
    case "CRITICAL":
      return <XCircle className="h-4 w-4 text-red-400 shrink-0" />
    case "WARNING":
      return <AlertTriangle className="h-4 w-4 text-yellow-400 shrink-0" />
    default:
      return <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
  }
}

// ─── Alert Card ──────────────────────────────────────────

function AlertCard({ alert }: { alert: AIAlert }) {
  const borderColor = {
    CRITICAL: "border-red-500/30",
    WARNING: "border-yellow-500/30",
    INFO: "border-blue-500/30",
  }

  return (
    <div
      className={`flex items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/30 ${borderColor[alert.severity]}`}
    >
      <AlertIcon severity={alert.severity} />
      <div className="flex-1 space-y-1.5">
        <div className="flex items-center gap-2">
          <SeverityBadge severity={alert.severity} />
          <span className="text-sm font-medium">{alert.title}</span>
        </div>
        <p className="text-xs text-muted-foreground">{alert.description}</p>
        {alert.suggestion && (
          <div className="rounded-md bg-primary/5 border border-primary/10 p-2 mt-2">
            <p className="text-[10px] text-primary/80 font-semibold mb-0.5">💡 Suggestion</p>
            <p className="text-xs text-muted-foreground">{alert.suggestion}</p>
          </div>
        )}
        <div className="flex items-center gap-2 pt-1">
          <Badge variant="outline" className="text-[9px] px-1.5 py-0">
            {alert.source}
          </Badge>
          <span className="text-[10px] text-muted-foreground">
            {new Date(alert.timestamp).toLocaleTimeString()}
          </span>
        </div>
      </div>
    </div>
  )
}

// ─── AI Alerts Panel ─────────────────────────────────────

export function AIAlertsPanel() {
  const [alerts, setAlerts] = useState<AIAlert[]>([])
  const [isScanning, startScan] = useTransition()
  const [lastScan, setLastScan] = useState<string | null>(null)

  // On mount, load demo alerts showing what the system can detect
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAlerts([
      {
        id: "1",
        severity: "CRITICAL",
        title: "API Contract Mismatch Detected",
        description:
          "Frontend LoginForm sends { username, password } but backend /api/auth/login expects { email, password }. This will cause 400 errors in production.",
        suggestion:
          "Align the field name — either update the frontend to send 'email' or update the backend to accept 'username'.",
        timestamp: new Date().toISOString(),
        source: "conflict",
      },
      {
        id: "2",
        severity: "WARNING",
        title: "Missing Rate Limiting",
        description:
          "POST /api/auth/login has no rate limiting configured. Vulnerable to brute-force attacks.",
        suggestion:
          "Add express-rate-limit middleware or implement a token bucket algorithm at the API gateway level.",
        timestamp: new Date(Date.now() - 300000).toISOString(),
        source: "security",
      },
      {
        id: "3",
        severity: "INFO",
        title: "Duplicate Utility Function",
        description:
          "formatDate() is defined in both utils/helpers.ts and lib/format.ts with identical logic.",
        suggestion:
          "Consolidate into a single export in lib/format.ts and update all imports.",
        timestamp: new Date(Date.now() - 600000).toISOString(),
        source: "quality",
      },
    ])
  }, [])

  function handleRunScan() {
    startScan(async () => {
      try {
        const res = await fetch("/api/ai/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "detect_conflicts",
            developerA: {
              name: "Alex",
              files: ["src/api/auth.ts", "src/middleware/jwt.ts"],
              changes:
                "// POST /api/auth/login\n// expects { email: string, password: string }\napp.post('/api/auth/login', async (req, res) => {\n  const { email, password } = req.body;\n});",
            },
            developerB: {
              name: "Sara",
              files: ["src/components/LoginForm.tsx"],
              changes:
                "const LoginForm = () => {\n  const [username, setUsername] = useState('');\n  fetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });\n};",
            },
          }),
        })

        if (res.ok) {
          const data = await res.json()
          if (data.result?.conflicts) {
            const newAlerts: AIAlert[] = data.result.conflicts.map(
              (c: { severity?: "WARNING" | "CRITICAL" | "INFO", title: string, description: string, files: string[], suggestion?: string }, i: number) => ({
                id: `scan-${Date.now()}-${i}`,
                severity: c.severity || "WARNING",
                title: c.title,
                description: c.description,
                suggestion: c.suggestion,
                timestamp: new Date().toISOString(),
                source: "conflict" as const,
              })
            )
            setAlerts((prev) => [...newAlerts, ...prev])
          }
        }
        setLastScan(new Date().toISOString())
      } catch {
        // AI not configured — keep demo alerts
        setLastScan(new Date().toISOString())
      }
    })
  }

  const criticalCount = alerts.filter((a) => a.severity === "CRITICAL").length
  const warningCount = alerts.filter((a) => a.severity === "WARNING").length

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              AI Impact Alerts
            </CardTitle>
            <CardDescription className="mt-1">
              Real-time architectural issues detected by AI across the team
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {criticalCount > 0 && (
              <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/20">
                {criticalCount} Critical
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge variant="outline" className="bg-yellow-500/10 text-yellow-400 border-yellow-500/20">
                {warningCount} Warning
              </Badge>
            )}
            <Button size="sm" variant="outline" onClick={handleRunScan} disabled={isScanning}>
              {isScanning ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-3.5 w-3.5" />
                  Run AI Scan
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[500px]">
          <div className="space-y-3">
            {alerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
            {alerts.length === 0 && (
              <div className="flex flex-col items-center py-8 gap-2">
                <Shield className="h-8 w-8 text-green-400/30" />
                <p className="text-sm text-muted-foreground">No issues detected</p>
              </div>
            )}
          </div>
        </ScrollArea>
        {lastScan && (
          <p className="text-[10px] text-muted-foreground mt-3 text-right">
            Last scan: {new Date(lastScan).toLocaleTimeString()}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
