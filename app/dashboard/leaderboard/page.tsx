"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Input } from "@/components/ui/input"
import { EasterEggModal } from "@/components/easter-egg-modal"
import { Trophy, Medal, Search } from "lucide-react"

interface Team {
  id: string
  team_name: string
  college_name: string
  score: number
  round2_score?: number
}

export default function LeaderboardPage() {
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [sudoEggOpen, setSudoEggOpen] = useState(false)
  const [sudoTriggered, setSudoTriggered] = useState(false)

  const loadTeams = async () => {
    const supabase = createClient()
    const { data: teamsData } = await supabase
      .from("teams")
      .select("id, team_name, college_name, score")
      .order("score", { ascending: false })

    if (!teamsData) {
      setLoading(false)
      return
    }

    // Get Round 2 scores for each team
    const teamsWithRound2 = await Promise.all(
      teamsData.map(async (team) => {
        const { data: submissions } = await supabase
          .from("coding_submissions")
          .select("score")
          .eq("team_id", team.id)

        const round2_score =
          submissions?.reduce((sum, sub) => sum + (sub.score || 0), 0) || 0

        return {
          ...team,
          round2_score,
        }
      })
    )

    // Sort by total score (Round 1 + Round 2)
    const sorted = teamsWithRound2.sort((a, b) => {
      const totalA = a.score + (a.round2_score || 0)
      const totalB = b.score + (b.round2_score || 0)
      return totalB - totalA
    })

    setTeams(sorted)
    setLoading(false)
  }

  useEffect(() => {
    loadTeams()
  }, [])

  // Detect "sudo" in search bar
  useEffect(() => {
    if (
      searchQuery.toLowerCase().includes("sudo") &&
      !sudoTriggered
    ) {
      setSudoTriggered(true)
      setSudoEggOpen(true)
    }
  }, [searchQuery, sudoTriggered])

  const filteredTeams = teams.filter(
    (t) =>
      t.team_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.college_name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getRankDisplay = (rank: number) => {
    if (rank === 1)
      return (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-yellow-500/20">
          <Trophy className="h-4 w-4 text-yellow-400" />
        </div>
      )
    if (rank === 2)
      return (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-400/20">
          <Medal className="h-4 w-4 text-gray-300" />
        </div>
      )
    if (rank === 3)
      return (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500/20">
          <Medal className="h-4 w-4 text-orange-400" />
        </div>
      )
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary/50 text-sm font-medium text-muted-foreground">
        {rank}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Leaderboard
        </h1>
        <p className="mt-2 text-muted-foreground">
          See who has claimed the most treasure
        </p>
      </div>

      {/* Search bar with sudo hint */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search teams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border-border/50 bg-secondary/30 pl-10 text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground/50 italic">
          Experienced Linux developers often elevate privileges before executing
          powerful commands.
        </p>
      </div>

      {/* Leaderboard table */}
      <div className="glass rounded-xl overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-12 border-b border-border/30 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <div className="col-span-1 text-center">Rank</div>
          <div className="col-span-4">Team</div>
          <div className="col-span-2 text-center">R1</div>
          <div className="col-span-2 text-center">R2</div>
          <div className="col-span-3 text-center">Total</div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            Loading teams...
          </div>
        ) : filteredTeams.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            No teams found
          </div>
        ) : (
          <div className="divide-y divide-border/20">
            {filteredTeams.map((team, index) => {
              const totalScore = team.score + (team.round2_score || 0)
              return (
                <div
                  key={team.id}
                  className={`grid grid-cols-12 items-center px-4 py-4 transition-colors hover:bg-secondary/20 ${
                    index < 3 ? "bg-primary/5" : ""
                  }`}
                >
                  <div className="col-span-1 flex justify-center">
                    {getRankDisplay(index + 1)}
                  </div>
                  <div className="col-span-4">
                    <div>
                      <p className="font-medium text-foreground">{team.team_name}</p>
                      <p className="text-xs text-muted-foreground">{team.college_name}</p>
                    </div>
                  </div>
                  <div className="col-span-2 text-center">
                    <span className="inline-flex items-center rounded-full bg-blue-500/10 px-2 py-1 text-sm font-bold text-blue-400">
                      {team.score}
                    </span>
                  </div>
                  <div className="col-span-2 text-center">
                    <span className="inline-flex items-center rounded-full bg-green-500/10 px-2 py-1 text-sm font-bold text-green-400">
                      {team.round2_score || 0}
                    </span>
                  </div>
                  <div className="col-span-3 text-center">
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
                      {totalScore}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Sudo Easter Egg */}
      <EasterEggModal
        open={sudoEggOpen}
        onOpenChange={setSudoEggOpen}
        title="Developer Access Granted"
        description="Root privileges detected. A secret developer challenge has been unlocked."
        question="What does this code output?"
        code={`for i in range(1,5):\n  print(i*i)`}
        options={[
          { label: "A", value: "1 4 9 16" },
          { label: "B", value: "1 2 3 4" },
          { label: "C", value: "1 3 5 7" },
          { label: "D", value: "2 4 6 8" },
        ]}
        correctAnswer="1 4 9 16"
        eggName="sudo_search"
        onSuccess={loadTeams}
      />
    </div>
  )
}
