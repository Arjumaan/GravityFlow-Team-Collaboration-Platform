"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export type WSMessage = {
  type: "terminal" | "agent_chat" | "status" | "heartbeat"
  room: string
  timestamp: string
  payload: unknown
}

interface UseWebSocketOptions {
  url: string
  room: string
  onMessage?: (msg: WSMessage) => void
  reconnectInterval?: number
  maxReconnectAttempts?: number
}

export function useWebSocket({
  url,
  room,
  onMessage,
  reconnectInterval = 3000,
  maxReconnectAttempts = 10,
}: UseWebSocketOptions) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<WSMessage | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectCount = useRef(0)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const connect = useCallback(function connectWs() {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    const fullUrl = `${url}?room=${encodeURIComponent(room)}`
    const ws = new WebSocket(fullUrl)

    ws.onopen = () => {
      setIsConnected(true)
      reconnectCount.current = 0
      // Send a join message
      ws.send(JSON.stringify({ type: "join", room }))
    }

    ws.onmessage = (event) => {
      try {
        const msg: WSMessage = JSON.parse(event.data)
        setLastMessage(msg)
        onMessage?.(msg)
      } catch {
        // Ignore malformed messages
      }
    }

    ws.onclose = () => {
      setIsConnected(false)
      wsRef.current = null

      // Auto-reconnect
      if (reconnectCount.current < maxReconnectAttempts) {
        reconnectCount.current++
        reconnectTimer.current = setTimeout(connectWs, reconnectInterval)
      }
    }

    ws.onerror = () => {
      ws.close()
    }

    wsRef.current = ws
  }, [url, room, onMessage, reconnectInterval, maxReconnectAttempts])

  const disconnect = useCallback(() => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current)
    }
    reconnectCount.current = maxReconnectAttempts // Prevent reconnect
    wsRef.current?.close()
  }, [maxReconnectAttempts])

  const sendMessage = useCallback((data: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data))
    }
  }, [])

  useEffect(() => {
    connect()
    return () => disconnect()
  }, [connect, disconnect])

  return { isConnected, lastMessage, sendMessage, disconnect, reconnect: connect }
}
