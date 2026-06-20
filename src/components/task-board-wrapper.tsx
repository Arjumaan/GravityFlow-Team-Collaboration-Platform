"use client"

import { useEffect, useState } from "react"
import { TaskBoard, Task } from "@/components/task-board"
import { Skeleton } from "@/components/ui/skeleton"

/**
 * Client wrapper that fetches tasks and renders the TaskBoard.
 * We call the server action from client via a fetch to an API route
 * to avoid passing Date objects across the wire boundary.
 */
export function TaskBoardWrapper() {
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/tasks")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load tasks")
        return res.json()
      })
      .then((data) => setTasks(data))
      .catch((err) => setError(err.message))
  }, [])

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm text-muted-foreground">
          {error}. Connect your database to enable task management.
        </p>
      </div>
    )
  }

  if (!tasks) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      </div>
    )
  }

  return <TaskBoard initialTasks={tasks} />
}
