"use client"

import { useEffect, useState } from "react"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { getNotifications, markNotificationAsRead } from "@/app/actions/notifications"

export function NotificationBell() {
  type Notification = { id: string; title: string; message: string; read: boolean; createdAt: Date }
  const [notifications, setNotifications] = useState<Notification[]>([])
  const unreadCount = notifications.filter(n => !n.read).length

  useEffect(() => {
    async function load() {
      const res = await getNotifications()
      if (res.success && res.notifications) {
        setNotifications(res.notifications)
      }
    }
    load()
  }, [])

  async function handleRead(id: string) {
    const res = await markNotificationAsRead(id)
    if (res.success) {
      setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n))
    }
  }

  return (
    <DropdownMenu>
      {/* @ts-expect-error - Radix/shadcn asChild typing mismatch */}
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No notifications
          </div>
        ) : (
          <div className="max-h-[300px] overflow-y-auto">
            {notifications.map(n => (
              <DropdownMenuItem
                key={n.id}
                className="flex flex-col items-start p-3 cursor-pointer"
                onClick={() => !n.read && handleRead(n.id)}
              >
                <div className="flex items-center gap-2">
                  {!n.read && <div className="h-2 w-2 rounded-full bg-blue-500" />}
                  <span className={`font-medium ${n.read ? 'text-muted-foreground' : ''}`}>{n.title}</span>
                </div>
                <span className="text-xs text-muted-foreground mt-1">{n.message}</span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
