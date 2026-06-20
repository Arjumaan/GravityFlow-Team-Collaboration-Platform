"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { LiveTerminal } from "@/components/live-terminal"
import { LiveAgentChat } from "@/components/live-agent-chat"

const DEMO_DEVELOPERS = [
  { id: "alex-workspace", name: "Alex (Backend)" },
  { id: "sara-workspace", name: "Sara (Frontend)" },
]

export function WorkspaceTab() {
  const [selectedDev, setSelectedDev] = useState(DEMO_DEVELOPERS[0].id)
  const [customRoom, setCustomRoom] = useState("")

  const activeRoom = customRoom || selectedDev

  return (
    <div className="space-y-4">
      {/* Developer Selector */}
      <div className="flex items-center gap-2 flex-wrap">
        {DEMO_DEVELOPERS.map((dev) => (
          <Button
            key={dev.id}
            variant={selectedDev === dev.id && !customRoom ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setSelectedDev(dev.id)
              setCustomRoom("")
            }}
          >
            {dev.name}
          </Button>
        ))}
        <div className="flex items-center gap-2 ml-auto">
          <Input
            placeholder="Custom room ID..."
            className="h-8 w-48 text-xs"
            value={customRoom}
            onChange={(e) => setCustomRoom(e.target.value)}
          />
        </div>
      </div>

      {/* Live Panels */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col h-[600px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Agent Chat Monitor</CardTitle>
            <CardDescription>Live AI agent conversation stream</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden">
            <LiveAgentChat room={activeRoom} />
          </CardContent>
        </Card>
        <Card className="flex flex-col h-[600px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Terminal Monitor</CardTitle>
            <CardDescription>Live terminal output stream</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden">
            <LiveTerminal room={activeRoom} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
