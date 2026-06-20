"use client"

import { useCallback, useRef, useState } from "react"
import { useWebSocket, WSMessage } from "@/hooks/use-websocket"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"

interface ChatMessage {
  id: string
  text: string
  timestamp: string
  role: "user" | "agent"
}

interface LiveAgentChatProps {
  room: string
  wsUrl?: string
}

export function LiveAgentChat({
  room,
  wsUrl = "ws://localhost:3000/api/ws",
}: LiveAgentChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  const onMessage = useCallback((msg: WSMessage) => {
    if (msg.type === "agent_chat") {
      const payload = msg.payload as { agentName: string; message: string; status?: "thinking" | "completed" | "error" };
      const text = payload.message;
      // Heuristic: lines starting with common agent prefixes are agent messages
      const isAgent =
        text.startsWith("[Agent]") ||
        text.startsWith("Agent:") ||
        text.includes("```") ||
        text.startsWith("✓") ||
        text.startsWith("→")

      setMessages((prev) => [
        ...prev.slice(-300),
        {
          id: `${Date.now()}-${Math.random()}`,
          text,
          timestamp: msg.timestamp,
          role: isAgent ? "agent" : "user",
        },
      ])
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
      <ScrollArea ref={scrollRef} className="flex-1 rounded-md border p-3">
        <div className="space-y-3">
          {messages.length === 0 ? (
            <p className="text-muted-foreground text-xs animate-pulse">
              Waiting for agent conversation...
            </p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">
                  [{new Date(msg.timestamp).toLocaleTimeString()}]{" "}
                  {msg.role === "agent" ? "Agent" : "Developer"}
                </span>
                <p
                  className={`text-sm p-3 rounded-lg ${
                    msg.role === "agent"
                      ? "border border-primary/20 bg-primary/5"
                      : "bg-muted"
                  }`}
                >
                  {msg.text}
                </p>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
