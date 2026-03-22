"use client"

import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { Input } from "@/components/ui/input"
import { EasterEggModal } from "@/components/easter-egg-modal"
import { Crown, Trophy, Medal, Search } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { AnimatePresence, motion } from "framer-motion"

interface Team {
  id: string
  team_name: string
  college_name: string
  score: number
  penalties?: number
}

interface FirstSolveEvent {
  id: string
  problemId: string
  problemTitle: string
  teamId: string
  teamName: string
  submissionTimestamp: string
}

interface FloatingNotification {
  id: string
  message: string
  type: "rank" | "first-solve"
}

interface RankedTeam extends Team {
  rank: number
  totalScore: number
}

export default function LeaderboardPage() {
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeRound, setActiveRound] = useState<"round1" | "round2" | "none">("none")
  const [notifications, setNotifications] = useState<FloatingNotification[]>([])
  const [highlightedTeamId, setHighlightedTeamId] = useState<string | null>(null)
  const [currentUserTeamId, setCurrentUserTeamId] = useState<string | null>(null)
  const [previousRanks, setPreviousRanks] = useState<Record<string, number>>({})
  const [sudoEggOpen, setSudoEggOpen] = useState(false)
  const [sudoTriggered, setSudoTriggered] = useState(false)

  const previousRanksRef = useRef<Record<string, number>>({})
  const hasHydratedRanksRef = useRef(false)
  const seenFirstSolveEventIdsRef = useRef<Set<string>>(new Set())
  const notificationTimeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const realtimeRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestUpdatedTeamIdRef = useRef<string | null>(null)

  const sortTeams = useCallback((inputTeams: Team[], round: "round1" | "round2" | "none") => {
    return [...inputTeams].sort((a, b) => {
      if (round === "round1") {
        const totalA = (a.score ?? 0) - (a.penalties ?? 0)
        const totalB = (b.score ?? 0) - (b.penalties ?? 0)

        const totalDiff = totalB - totalA
        if (totalDiff !== 0) return totalDiff

        const penaltyDiff = (a.penalties ?? 0) - (b.penalties ?? 0)
        if (penaltyDiff !== 0) return penaltyDiff

        return a.team_name.localeCompare(b.team_name)
      }

      const scoreDiff = (b.score ?? 0) - (a.score ?? 0)
      if (scoreDiff !== 0) return scoreDiff

      const penaltyDiff = (a.penalties ?? 0) - (b.penalties ?? 0)
      if (penaltyDiff !== 0) return penaltyDiff

      return a.team_name.localeCompare(b.team_name)
    })
  }, [])

  const pushNotification = useCallback((message: string, type: "rank" | "first-solve") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setNotifications((prev) => [{ id, message, type }, ...prev].slice(0, 6))

    const timeout = setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id))
      delete notificationTimeoutsRef.current[id]
    }, 4500)

    notificationTimeoutsRef.current[id] = timeout
  }, [])

  const fetchFirstSolveEvents = useCallback(async () => {
    const response = await fetch("/api/leaderboard/round2/first-solves", {
      cache: "no-store",
    })

    if (!response.ok) {
      return [] as FirstSolveEvent[]
    }

    const payload = await response.json()
    return Array.isArray(payload.events) ? (payload.events as FirstSolveEvent[]) : []
  }, [])

  const processLeaderboardChanges = useCallback(
    (
      incomingTeams: Team[],
      triggerRankNotifications: boolean,
      round: "round1" | "round2" | "none"
    ) => {
      const sortedTeams = sortTeams(incomingTeams, round)

      const newRanks: Record<string, number> = {}
      sortedTeams.forEach((team, index) => {
        newRanks[team.id] = index + 1
      })

      if (triggerRankNotifications && hasHydratedRanksRef.current) {
        for (const team of sortedTeams) {
          const oldRank = previousRanksRef.current[team.id] ?? Number.POSITIVE_INFINITY
          const newRank = newRanks[team.id]
          const totalScore =
            round === "round1"
              ? (team.score ?? 0) - (team.penalties ?? 0)
              : (team.score ?? 0)

          if (newRank <= 3 && oldRank !== newRank) {
            pushNotification(
              `🔥 Team ${team.team_name} reached Rank #${newRank} with ${totalScore} points!`,
              "rank"
            )
          }
        }
      }

      setPreviousRanks(newRanks)
      previousRanksRef.current = newRanks
      hasHydratedRanksRef.current = true
      setTeams(sortedTeams)
    },
    [pushNotification, sortTeams]
  )

  const loadTeams = useCallback(async (triggerRankNotifications = false) => {
    const res = await fetch("/api/leaderboard/round2", { cache: "no-store" })
    if (!res.ok) {
      setLoading(false)
      return
    }

    const payload = await res.json()
    const incomingTeams = Array.isArray(payload.teams) ? (payload.teams as Team[]) : []
    const nextRound = (payload.activeRound ?? "none") as "round1" | "round2" | "none"
    processLeaderboardChanges(incomingTeams, triggerRankNotifications, nextRound)
    setActiveRound(nextRound)
    setLoading(false)
  }, [processLeaderboardChanges])

  const checkNewFirstSolves = useCallback(
    async (triggerNotifications: boolean) => {
      const events = await fetchFirstSolveEvents()

      if (!triggerNotifications) {
        seenFirstSolveEventIdsRef.current = new Set(events.map((event) => event.id))
        return
      }

      for (const event of events) {
        if (!seenFirstSolveEventIdsRef.current.has(event.id)) {
          seenFirstSolveEventIdsRef.current.add(event.id)
          pushNotification(
            `⚡ Team ${event.teamName} solved ${event.problemTitle} first!`,
            "first-solve"
          )
        }
      }
    },
    [fetchFirstSolveEvents, pushNotification]
  )

  useEffect(() => {
    loadTeams(false)
  }, [loadTeams])

  useEffect(() => {
    if (activeRound !== "round2") {
      return
    }

    checkNewFirstSolves(false)
  }, [activeRound, checkNewFirstSolves])

  useEffect(() => {
    const initCurrentUser = async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setCurrentUserTeamId(user?.id ?? null)
    }

    initCurrentUser()
  }, [])

  useEffect(() => {
    if (activeRound === "none") {
      return
    }

    const supabase = createClient()

    const queueRefresh = (updatedTeamId?: string) => {
      if (updatedTeamId) {
        latestUpdatedTeamIdRef.current = updatedTeamId
      }

      if (realtimeRefreshTimerRef.current) {
        clearTimeout(realtimeRefreshTimerRef.current)
      }

      realtimeRefreshTimerRef.current = setTimeout(async () => {
        await loadTeams(true)
        if (activeRound === "round2") {
          await checkNewFirstSolves(true)
        }

        if (latestUpdatedTeamIdRef.current) {
          setHighlightedTeamId(latestUpdatedTeamIdRef.current)
          const highlightedId = latestUpdatedTeamIdRef.current
          setTimeout(() => {
            setHighlightedTeamId((prev) => (prev === highlightedId ? null : prev))
          }, 1400)
        }

        latestUpdatedTeamIdRef.current = null
      }, 250)
    }

    const leaderboardChannel = supabase
      .channel(`live-${activeRound}-leaderboard`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "leaderboard" },
        (payload) => {
          const teamId = (payload.new as { team_id?: string } | null)?.team_id
          queueRefresh(teamId)
        }
      )
      .subscribe()

    return () => {
      if (realtimeRefreshTimerRef.current) {
        clearTimeout(realtimeRefreshTimerRef.current)
        realtimeRefreshTimerRef.current = null
      }
      supabase.removeChannel(leaderboardChannel)
    }
  }, [activeRound, checkNewFirstSolves, loadTeams])

  useEffect(() => {
    return () => {
      for (const timeout of Object.values(notificationTimeoutsRef.current)) {
        clearTimeout(timeout)
      }
      notificationTimeoutsRef.current = {}
    }
  }, [])

  // Detect "sudo" in search bar
  useEffect(() => {
    if (
      activeRound === "round1" &&
      searchQuery.toLowerCase().includes("sudo") &&
      !sudoTriggered
    ) {
      setSudoTriggered(true)
      setSudoEggOpen(true)
    }
  }, [searchQuery, sudoTriggered, activeRound])

  const filteredTeams = teams.filter(
    (t) =>
      t.team_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.college_name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const rankedFilteredTeams = useMemo(() => {
    return filteredTeams.map((team) => ({
      ...team,
      rank: previousRanks[team.id] ?? 0,
      totalScore: (team.score ?? 0) - (team.penalties ?? 0),
    }))
  }, [filteredTeams, previousRanks])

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
      {notifications.length > 0 && (
        <div className="fixed right-4 top-4 z-[250] flex w-[min(90vw,360px)] flex-col gap-2">
          <AnimatePresence>
            {notifications.map((notification) => (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className={`rounded-lg border px-4 py-3 text-sm shadow-lg backdrop-blur ${
                  notification.type === "rank"
                    ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                    : "border-cyan-400/40 bg-cyan-500/15 text-cyan-100"
                }`}
              >
                {notification.message}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          {activeRound === "round1"
            ? "Round 1 Leaderboard"
            : activeRound === "round2"
              ? "Round 2 Leaderboard"
              : "Leaderboard"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {activeRound === "round1"
            ? "Round 1 rankings are live"
            : activeRound === "round2"
              ? "Round 2 rankings are live"
              : "Competition has not started yet."}
        </p>
      </div>

      {activeRound === "none" ? (
        <div className="glass rounded-xl px-6 py-16 text-center text-muted-foreground">
          Competition has not started yet.
        </div>
      ) : (
        <>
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
            {activeRound === "round1" ? (
              <div className="grid grid-cols-12 border-b border-border/30 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <div className="col-span-1 text-center">Rank</div>
                <div className="col-span-4">Team Name</div>
                <div className="col-span-2 text-center">Received Score</div>
                <div className="col-span-2 text-center">Penalties</div>
                <div className="col-span-3 text-center">Total Score</div>
              </div>
            ) : (
              <div className="grid grid-cols-12 border-b border-border/30 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <div className="col-span-1 text-center">Rank</div>
                <div className="col-span-6">Team</div>
                <div className="col-span-3 text-center">Score</div>
                <div className="col-span-2 text-center">Pen.</div>
              </div>
            )}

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
                {rankedFilteredTeams.map((team) => {
                  const rank = team.rank
                  const isTop1 = rank === 1
                  const isTop2 = rank === 2
                  const isTop3 = rank === 3
                  const isHighlighted = highlightedTeamId === team.id
                  const isCurrentUserTeam = currentUserTeamId === team.id
                  const displayedScore = activeRound === "round1" ? team.totalScore : (team.score ?? 0)

                  const rowClassName = isTop1
                    ? "bg-yellow-500/12"
                    : isTop2
                      ? "bg-slate-200/8"
                      : isTop3
                        ? "bg-orange-500/10"
                        : ""

                  return (
                    <motion.div
                      layout
                      transition={{ type: "spring", stiffness: 320, damping: 32 }}
                      key={team.id}
                      className={`grid grid-cols-12 items-center px-4 py-4 transition-all duration-500 hover:bg-secondary/20 ${rowClassName} ${
                        isHighlighted ? "ring-2 ring-cyan-400/60" : ""
                      } ${isCurrentUserTeam ? "ring-1 ring-primary/40" : ""}`}
                    >
                      <div className="col-span-1 flex justify-center">
                        {rank === 1 ? (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-yellow-500/20">
                            <Crown className="h-4 w-4 text-yellow-300" />
                          </div>
                        ) : (
                          getRankDisplay(rank)
                        )}
                      </div>
                      <div className={activeRound === "round1" ? "col-span-4" : "col-span-6"}>
                        <div>
                          <p className="font-medium text-foreground">{team.team_name}</p>
                          <p className="text-xs text-muted-foreground">{team.college_name}</p>
                        </div>
                      </div>
                      {activeRound === "round1" ? (
                        <>
                          <div className="col-span-2 text-center">
                            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
                              {team.score ?? 0}
                            </span>
                          </div>
                          <div className="col-span-2 text-center">
                            <span className="inline-flex items-center rounded-full bg-amber-500/10 px-3 py-1 text-sm font-bold text-amber-400">
                              {team.penalties ?? 0}
                            </span>
                          </div>
                          <div className="col-span-3 text-center">
                            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-3 py-1 text-sm font-bold text-emerald-300">
                              {displayedScore}
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="col-span-3 text-center">
                            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
                              {displayedScore}
                            </span>
                          </div>
                          <div className="col-span-2 text-center">
                            <span className="inline-flex items-center rounded-full bg-amber-500/10 px-3 py-1 text-sm font-bold text-amber-400">
                              {team.penalties ?? 0}
                            </span>
                          </div>
                        </>
                      )}
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Sudo Easter Egg */}
      {activeRound === "round1" && (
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
      )}
    </div>
  )
}
