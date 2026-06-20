"use client"

import { useCallback, useRef, useState } from "react"
import { useWebSocket, WSMessage } from "@/hooks/use-websocket"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"

interface TerminalLine {
  id: string
  text: string
  timestamp: string
}

interface LiveTerminalProps {
  room: string
  wsUrl?: string
}

export function LiveTerminal({
  room,
  wsUrl = "ws://localhost:3000/api/ws",
}: LiveTerminalProps) {
  const [lines, setLines] = useState<TerminalLine[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  const onMessage = useCallback((msg: WSMessage) => {
    if (msg.type === "terminal") {
      setLines((prev) => [
        ...prev.slice(-500), // Keep last 500 lines to prevent memory leaks
        {
          id: `${Date.now()}-${Math.random()}`,
          text: (msg.payload as { text: string }).text,
          timestamp: msg.timestamp,
        },
      ])
      // Auto-scroll to bottom
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
      })
    }
  }, [])

  const { isConnected } = useWebSocket({ url: wsUrl, room, onMessage })

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted-foreground font-mono">
          {room}
        </span>
        <Badge
          variant="outline"
          className={
            isConnected
              ? "bg-green-500/10 text-green-400 border-green-500/30"
              : "bg-red-500/10 text-red-400 border-red-500/30"
          }
        >
          {isConnected ? "LIVE" : "OFFLINE"}
        </Badge>
      </div>
      <ScrollArea ref={scrollRef} className="flex-1 rounded-md border bg-black/80 font-mono text-sm p-3">
        <div className="space-y-0.5">
          {lines.length === 0 ? (
            <p className="text-muted-foreground text-xs animate-pulse">
              Waiting for terminal output...
            </p>
          ) : (
            lines.map((line) => (
              <div key={line.id} className="flex gap-2">
                <span className="text-muted-foreground/50 text-xs shrink-0 select-none">
                  {new Date(line.timestamp).toLocaleTimeString()}
                </span>
                <span className="text-green-400 break-all">{line.text}</span>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
