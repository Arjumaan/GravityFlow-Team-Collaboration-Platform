"use client"

import { useState, useTransition } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  ArrowUpDown,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react"
import {
  createTask,
  updateTaskStatus,
  deleteTask,
} from "@/app/actions/tasks"

export type Task = {
  id: string
  title: string
  description: string | null
  status: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE"
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
  assigneeId: string | null
  assignee: { id: string; name: string | null; image: string | null } | null
  createdAt: Date
  updatedAt: Date
}

const STATUS_COLUMNS = [
  { key: "TODO" as const, label: "To Do", color: "text-muted-foreground" },
  { key: "IN_PROGRESS" as const, label: "In Progress", color: "text-blue-400" },
  { key: "REVIEW" as const, label: "Review", color: "text-yellow-400" },
  { key: "DONE" as const, label: "Done", color: "text-green-400" },
]

const PRIORITY_STYLES: Record<string, string> = {
  LOW: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  MEDIUM: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  HIGH: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  CRITICAL: "bg-red-500/10 text-red-400 border-red-500/20",
}

export function TaskBoard({ initialTasks }: { initialTasks: Task[] }) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [isPending, startTransition] = useTransition()
  const [newTaskTitle, setNewTaskTitle] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)

  function handleCreateTask() {
    if (!newTaskTitle.trim()) return
    startTransition(async () => {
      const task = await createTask({ title: newTaskTitle })
      setTasks((prev) => [
        { ...task, assignee: null, description: null } as Task,
        ...prev,
      ])
      setNewTaskTitle("")
      setDialogOpen(false)
    })
  }

  function handleMoveTask(taskId: string, newStatus: Task["status"]) {
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    )
    startTransition(async () => {
      await updateTaskStatus(taskId, newStatus)
    })
  }

  function handleDeleteTask(taskId: string) {
    setTasks((prev) => prev.filter((t) => t.id !== taskId))
    startTransition(async () => {
      await deleteTask(taskId)
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Task Board</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          {/* @ts-expect-error - Radix/shadcn asChild typing mismatch */}
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              New Task
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Task</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <Input
                placeholder="Task title..."
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateTask()}
              />
              <Button onClick={handleCreateTask} disabled={isPending} className="w-full">
                {isPending ? "Creating..." : "Create Task"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {STATUS_COLUMNS.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.key)
          return (
            <div key={col.key} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-semibold ${col.color}`}>
                  {col.label}
                </h3>
                <Badge variant="outline" className="text-xs">
                  {columnTasks.length}
                </Badge>
              </div>
              <ScrollArea className="h-[calc(100vh-320px)]">
                <div className="space-y-2 pr-2">
                  {columnTasks.map((task) => (
                    <Card key={task.id} className="group cursor-default">
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-start justify-between">
                          <p className="text-sm font-medium leading-tight">
                            {task.title}
                          </p>
                          <DropdownMenu>
                            {/* @ts-expect-error - Radix/shadcn asChild typing mismatch */}
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <MoreHorizontal className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {STATUS_COLUMNS.filter((s) => s.key !== task.status).map(
                                (s) => (
                                  <DropdownMenuItem
                                    key={s.key}
                                    onClick={() => handleMoveTask(task.id, s.key)}
                                  >
                                    <ArrowUpDown className="mr-2 h-3.5 w-3.5" />
                                    Move to {s.label}
                                  </DropdownMenuItem>
                                )
                              )}
                              <DropdownMenuItem
                                onClick={() => handleDeleteTask(task.id)}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="mr-2 h-3.5 w-3.5" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-1.5 py-0 ${PRIORITY_STYLES[task.priority]}`}
                          >
                            {task.priority}
                          </Badge>
                          {task.assignee && (
                            <span className="text-[10px] text-muted-foreground">
                              → {task.assignee.name || "Unassigned"}
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {columnTasks.length === 0 && (
                    <div className="rounded-md border border-dashed p-4 text-center">
                      <p className="text-xs text-muted-foreground">No tasks</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          )
        })}
      </div>
    </div>
  )
}
