import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Activity, ShieldAlert, Cpu, GitBranch, TerminalSquare, Settings } from "lucide-react"

export default function AnalyticsDashboard() {
  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">AI & Analytics Engine</h2>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
            Enterprise Tier Active
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Developer Productivity</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">92%</div>
            <p className="text-xs text-muted-foreground">+4% from last week</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Refactor Suggestions</CardTitle>
            <Cpu className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">14 Pending</div>
            <p className="text-xs text-muted-foreground">3 Auto-merged safely</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Security & Drift Alerts</CardTitle>
            <ShieldAlert className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">2 Critical</div>
            <p className="text-xs text-muted-foreground">API Contract mismatch detected</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Automated Workflows</CardTitle>
            <GitBranch className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8 Active</div>
            <p className="text-xs text-muted-foreground">Smart PR labeling enabled</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>AI Vulnerability & Tech Debt Scan</CardTitle>
            <CardDescription>
              Continuous structural impact view & architectural drift detection.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="space-y-1">
                <p className="text-sm font-medium leading-none">Frontend Payload Mismatch</p>
                <p className="text-sm text-muted-foreground">
                  Detected in UserProfile.tsx vs backend /api/users
                </p>
              </div>
              <Badge variant="destructive">High Risk</Badge>
            </div>
            <div className="flex items-center justify-between border-b pb-4">
              <div className="space-y-1">
                <p className="text-sm font-medium leading-none">Unoptimized DB Query</p>
                <p className="text-sm text-muted-foreground">
                  Missing index on Notification table (role field)
                </p>
              </div>
              <Badge variant="outline" className="text-yellow-600 border-yellow-600">Moderate</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium leading-none">Auto-Generated Tests</p>
                <p className="text-sm text-muted-foreground">
                  12 Jest specs generated for recent auth refactor
                </p>
              </div>
              <Badge variant="secondary">Completed</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Deep Monitoring</CardTitle>
            <CardDescription>Live Antigravity Coding Sessions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            <div className="flex items-center">
              <TerminalSquare className="h-9 w-9 text-primary mr-4" />
              <div className="ml-4 space-y-1">
                <p className="text-sm font-medium leading-none">Alex (Agent Terminal)</p>
                <p className="text-xs text-muted-foreground">Context Switching Detected</p>
              </div>
              <div className="ml-auto font-medium text-xs text-green-500">LIVE</div>
            </div>
            <div className="flex items-center">
              <TerminalSquare className="h-9 w-9 text-muted-foreground mr-4" />
              <div className="ml-4 space-y-1">
                <p className="text-sm font-medium leading-none">Sara (Agent Terminal)</p>
                <p className="text-xs text-muted-foreground">Idle for 45 minutes</p>
              </div>
              <div className="ml-auto font-medium text-xs text-muted-foreground">IDLE</div>
            </div>
            <div className="flex items-center">
              <Settings className="h-9 w-9 text-muted-foreground mr-4" />
              <div className="ml-4 space-y-1">
                <p className="text-sm font-medium leading-none">Agent Prompt Engineering</p>
                <p className="text-xs text-muted-foreground">Tracking system behavior</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
