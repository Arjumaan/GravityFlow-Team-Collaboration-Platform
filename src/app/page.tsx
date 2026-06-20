import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WorkspaceTab } from "@/components/workspace-tab"
import { TaskBoardWrapper } from "@/components/task-board-wrapper"
import { AIAlertsPanel } from "@/components/ai-alerts-panel"
import { PRReviewPanel } from "@/components/pr-review-panel"
import { TeamRoster } from "@/components/team-roster"
import { AnalyticsDashboard } from "@/components/analytics-dashboard"
import { ActivityTimeline } from "@/components/activity-timeline"
import { SettingsPanel } from "@/components/settings-panel"
import { NotificationBell } from "@/components/notification-bell"

export default function Dashboard() {
  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Command Center</h2>
        <div className="flex items-center gap-4">
          <NotificationBell />
        </div>
      </div>
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="overflow-x-auto overflow-y-hidden justify-start w-full md:w-auto h-auto p-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="workspace">Live Workspace</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="prs">Pull Requests</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* ── Overview Tab ────────────────────────────── */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Task Completion</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">78%</div>
                <p className="text-xs text-muted-foreground">+2% from last week</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Agents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">3</div>
                <p className="text-xs text-muted-foreground">Across 4 branches</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Open PRs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">2</div>
                <p className="text-xs text-muted-foreground">Pending Review</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Security Alerts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">1</div>
                <p className="text-xs text-muted-foreground">Needs immediate attention</p>
              </CardContent>
            </Card>
          </div>

          {/* AI Alerts Panel */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <div className="col-span-4">
              <AIAlertsPanel />
            </div>
            <div className="col-span-3 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Team Live Status</CardTitle>
                  <CardDescription>Active developers in Antigravity.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div className="flex items-center">
                      <div className="ml-4 space-y-1">
                        <p className="text-sm font-medium leading-none">Alex (Backend)</p>
                        <p className="text-sm text-muted-foreground">Working on JWT Middleware</p>
                      </div>
                      <div className="ml-auto font-medium">
                        <Badge variant="default" className="bg-green-500/20 text-green-500">LIVE</Badge>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <div className="ml-4 space-y-1">
                        <p className="text-sm font-medium leading-none">Sara (Frontend)</p>
                        <p className="text-sm text-muted-foreground">Login Form UI</p>
                      </div>
                      <div className="ml-auto font-medium">
                        <Badge variant="default" className="bg-green-500/20 text-green-500">LIVE</Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <ActivityTimeline />
            </div>
          </div>
        </TabsContent>

        {/* ── Live Workspace Tab ──────────────────────── */}
        <TabsContent value="workspace" className="space-y-4">
          <WorkspaceTab />
        </TabsContent>

        {/* ── Tasks Tab ───────────────────────────────── */}
        <TabsContent value="tasks" className="space-y-4">
          <TaskBoardWrapper />
        </TabsContent>

        {/* ── Pull Requests Tab ───────────────────────── */}
        <TabsContent value="prs" className="space-y-4">
          <PRReviewPanel />
        </TabsContent>

        {/* ── Team Tab ────────────────────────────────── */}
        <TabsContent value="team" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="col-span-2">
              <TeamRoster />
            </div>
            <div className="col-span-1">
              <ActivityTimeline />
            </div>
          </div>
        </TabsContent>

        {/* ── Analytics Tab ───────────────────────────── */}
        <TabsContent value="analytics" className="space-y-4">
          <AnalyticsDashboard />
        </TabsContent>

        {/* ── Settings Tab ────────────────────────────── */}
        <TabsContent value="settings" className="space-y-4">
          <div className="max-w-2xl">
            <SettingsPanel />
          </div>
        </TabsContent>

      </Tabs>
    </div>
  )
}
