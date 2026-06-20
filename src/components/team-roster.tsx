"use client"

import { useEffect, useState } from "react"
import { getTeamMembers, updateMemberRole, removeTeamMember } from "@/app/actions/team"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, UserCog, UserMinus, User, Loader2 } from "lucide-react"
import { Role } from "@prisma/client"

export function TeamRoster() {
  type TeamMember = { id: string; name: string | null; email: string | null; image: string | null; role: Role }
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadTeam() {
      const res = await getTeamMembers()
      if (res.success && res.users) {
        setMembers(res.users)
      }
      setLoading(false)
    }
    loadTeam()
  }, [])

  async function handleRoleChange(userId: string, newRole: Role) {
    const res = await updateMemberRole(userId, newRole)
    if (res.success) {
      setMembers(members.map(m => m.id === userId ? { ...m, role: newRole } : m))
    }
  }

  async function handleRemove(userId: string) {
    if (confirm("Are you sure you want to remove this team member?")) {
      const res = await removeTeamMember(userId)
      if (res.success) {
        setMembers(members.filter(m => m.id !== userId))
      }
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Team Roster</CardTitle>
          <CardDescription>Manage your engineering team</CardDescription>
        </div>
        <Button size="sm">Invite Member</Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : members.length === 0 ? (
          <div className="text-center p-8 text-sm text-muted-foreground">
            No team members found.
          </div>
        ) : (
          <div className="space-y-4">
            {members.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarImage src={member.image || ""} />
                    <AvatarFallback><User className="h-4 w-4" /></AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">{member.name || "Unknown User"}</p>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Badge variant={member.role === "LEADER" ? "default" : "secondary"}>
                    {member.role}
                  </Badge>
                  <DropdownMenu>
                    {/* @ts-expect-error - Radix/shadcn asChild typing mismatch */}
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleRoleChange(member.id, member.role === "LEADER" ? "MEMBER" : "LEADER")}>
                        <UserCog className="mr-2 h-4 w-4" />
                        Make {member.role === "LEADER" ? "Member" : "Leader"}
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => handleRemove(member.id)}>
                        <UserMinus className="mr-2 h-4 w-4" />
                        Remove Member
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
