"use client"

import { useEffect, useState } from "react"
import { getActivityLogs } from "@/app/actions/activity"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Loader2, Activity } from "lucide-react"

export function ActivityTimeline() {
  type ActivityLog = { id: string; action: string; details: string | null; createdAt: Date; user: { name: string | null; image: string | null; email: string | null } }
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadLogs() {
      const res = await getActivityLogs()
      if (res.success && res.logs) {
        setLogs(res.logs)
      }
      setLoading(false)
    }
    loadLogs()
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Activity Timeline
        </CardTitle>
        <CardDescription>Recent team events</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center p-4">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center p-4 text-sm text-muted-foreground">
            No recent activity.
          </div>
        ) : (
          <div className="relative border-l border-muted ml-3 space-y-6">
            {logs.map((log) => (
              <div key={log.id} className="relative pl-6">
                <div className="absolute -left-3 top-0 bg-background border rounded-full p-1">
                  <Avatar className="h-4 w-4">
                    <AvatarImage src={log.user.image || ""} />
                    <AvatarFallback className="text-[8px]">U</AvatarFallback>
                  </Avatar>
                </div>
                <div className="space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">{log.user.name || log.user.email}</span>{" "}
                    {log.action}
                  </p>
                  {log.details && (
                    <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md">
                      {log.details}
                    </p>
                  )}
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
