/**
 * WebSocket Connection Manager
 *
 * Manages multiple "rooms" — one per developer workspace.
 * The Antigravity Connector daemon connects as a producer,
 * and the Team Leader dashboard connects as a consumer.
 */

type MessageHandler = (data: unknown) => void

interface Room {
  id: string
  listeners: Set<MessageHandler>
}

class WSConnectionManager {
  private rooms: Map<string, Room> = new Map()

  /**
   * Join (or create) a room for a specific developer workspace.
   */
  join(roomId: string, handler: MessageHandler): () => void {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, { id: roomId, listeners: new Set() })
    }
    const room = this.rooms.get(roomId)!
    room.listeners.add(handler)

    // Return an unsubscribe function
    return () => {
      room.listeners.delete(handler)
      if (room.listeners.size === 0) {
        this.rooms.delete(roomId)
      }
    }
  }

  /**
   * Broadcast a message to all listeners in a room.
   */
  broadcast(roomId: string, data: unknown): void {
    const room = this.rooms.get(roomId)
    if (!room) return
    room.listeners.forEach((handler) => handler(data))
  }

  /**
   * Get active room IDs.
   */
  getActiveRooms(): string[] {
    return Array.from(this.rooms.keys())
  }

  /**
   * Get listener count for a room.
   */
  getListenerCount(roomId: string): number {
    return this.rooms.get(roomId)?.listeners.size ?? 0
  }
}

// Singleton — shared across the Next.js server runtime
const globalForWS = globalThis as unknown as { wsManager: WSConnectionManager }
export const wsManager = globalForWS.wsManager || new WSConnectionManager()
if (process.env.NODE_ENV !== "production") globalForWS.wsManager = wsManager
