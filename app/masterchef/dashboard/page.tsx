"use client"

import { useState, useEffect, useCallback, useMemo, Fragment } from "react"
import { useRouter } from "next/navigation"
import {
  Terminal,
  LogOut,
  Play,
  Square,
  RefreshCw,
  Trophy,
  MessageSquare,
  Send,
  Loader2,
  Code2,
  FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { AdminCodingProblems } from "@/components/admin/CodingProblems"

interface Team {
  id: string
  team_name: string
  college_name: string
  round1_score: number
  round1_penalties?: number
  round2_score: number
  round2_penalties?: number
  total_score: number
  penalties: number | null
}

interface Round2Submission {
  id: string
  team_id: string
  test_cases_passed: number | null
  total_test_cases: number | null
  execution_time_ms: number | null
  memory_used_mb: number | null
  team: {
    id: string
    team_name: string
    college_name: string
  }
  problem_id: string
  coding_problem: {
    id: string
    title: string
  } | null
  programming_language: string
  status: string
  score: number
  submission_timestamp: string
  source_code: string
}

interface Round1Submission {
  id: string
  question_id: number
  selected_option: string
  is_correct: boolean
  created_at: string
}

type LeaderboardRound = "round1" | "round2"
type SubmissionsRound = "round1" | "round2"

type Tab = "competition" | "leaderboard" | "messaging" | "coding" | "submissions"

export default function AdminDashboardPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<Tab>("competition")

  // Competition state (Round 1)
  const [competitionStarted, setCompetitionStarted] = useState(false)
  const [competitionStartTime, setCompetitionStartTime] = useState<string | null>(null)
  const [competitionLoading, setCompetitionLoading] = useState(false)
  const [stateLoading, setStateLoading] = useState(true)

  // Round 2 config (qualifiers / open state)
  const [round2Config, setRound2Config] = useState<{
    is_started: boolean
    is_finished: boolean
    qualifying_teams: number
    duration_minutes: number | null
  } | null>(null)
  const [round2Loading, setRound2Loading] = useState(true)
  const [round2Updating, setRound2Updating] = useState(false)

  // Reset leaderboard
  const [resettingLeaderboard, setResettingLeaderboard] = useState(false)

  // Leaderboard
  const [teams, setTeams] = useState<Team[]>([])
  const [leaderboardLoading, setLeaderboardLoading] = useState(false)
  const [leaderboardRound, setLeaderboardRound] = useState<LeaderboardRound>("round1")

  // Submissions
  const [submissionsRound, setSubmissionsRound] = useState<SubmissionsRound>("round1")
  const [selectedSubmissionTeamId, setSelectedSubmissionTeamId] = useState<string | null>(null)
  const [round1Submissions, setRound1Submissions] = useState<Round1Submission[]>([])
  const [round2Submissions, setRound2Submissions] = useState<Round2Submission[]>([])
  const [submissionsLoading, setSubmissionsLoading] = useState(false)
  const [expandedRound2SubmissionId, setExpandedRound2SubmissionId] = useState<string | null>(null)

  // Messaging
  const [messageTarget, setMessageTarget] = useState("all")
  const [messageContent, setMessageContent] = useState("")
  const [messageSending, setMessageSending] = useState(false)

  // ── Fetch competition state ──────────────────────────────────────────────
  const fetchCompetitionState = useCallback(async () => {
    const res = await fetch("/api/admin/competition")
    if (res.ok) {
      const data = await res.json()
      setCompetitionStarted(data.is_started ?? false)
      setCompetitionStartTime(data.started_at ?? null)
    }
    setStateLoading(false)
  }, [])

  // ── Fetch Round 2 config ─────────────────────────────────────────────────
  const fetchRound2Config = useCallback(async () => {
    setRound2Loading(true)
    const res = await fetch("/api/admin/round2-config")
    if (res.ok) {
      const data = await res.json()
      setRound2Config(data)
    }
    setRound2Loading(false)
  }, [])

  // ── Fetch leaderboard ────────────────────────────────────────────────────
  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true)
    try {
      const res = await fetch("/api/admin/leaderboard")
      if (res.ok) {
        const data = await res.json()
        setTeams(data?.teams || [])
      } else {
        const errorText = await res.text()
        console.error("Leaderboard fetch error:", res.status, errorText)
        toast.error(`Failed to load leaderboard: ${res.status}`)
        setTeams([])
      }
    } catch (err) {
      console.error("Leaderboard fetch exception:", err)
      toast.error("Failed to load leaderboard")
      setTeams([])
    } finally {
      setLeaderboardLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCompetitionState()
    fetchRound2Config()
    fetchLeaderboard()
  }, [fetchCompetitionState, fetchRound2Config, fetchLeaderboard])

  // Auto-refresh leaderboard every 15 seconds when on that tab
  useEffect(() => {
    if (activeTab !== "leaderboard") return
    const interval = setInterval(fetchLeaderboard, 15000)
    return () => clearInterval(interval)
  }, [activeTab, fetchLeaderboard])

  // ── Toggle competition ───────────────────────────────────────────────────
  const handleToggleCompetition = async () => {
    setCompetitionLoading(true)
    const next = !competitionStarted
    const res = await fetch("/api/admin/competition", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_started: next }),
    })
    if (res.ok) {
      const payload = await res.json()
      setCompetitionStarted(Boolean(payload.round1Active ?? next))
      if (payload.round1Active === true) {
        setRound2Config((prev) => (prev ? { ...prev, is_started: false } : prev))
      }
      toast.success(next ? "Competition started!" : "Competition stopped.")
    } else {
      toast.error("Failed to update competition state.")
    }
    setCompetitionLoading(false)
  }

  // ── Update Round 2 config ───────────────────────────────────────────────
  const updateRound2Config = async (updates: {
    is_started?: boolean
    qualifying_teams?: number
  }) => {
    setRound2Updating(true)
    try {
      console.log("Updating Round 2 config with:", updates)
      const res = await fetch("/api/admin/round2-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      })
      console.log("Response status:", res.status, "ok:", res.ok)
      
      const data = await res.json()
      console.log("Response data:", data)
      
      if (res.ok) {
        setRound2Config(data)
        if (data.round2Active === true) {
          setCompetitionStarted(false)
          setCompetitionStartTime(null)
        }
        toast.success("Round 2 configuration updated")
      } else {
        const errorMsg = data?.error || "Failed to update Round 2 configuration"
        console.error("API error:", errorMsg)
        toast.error(errorMsg)
      }
    } catch (err) {
      console.error("Error updating Round 2 config:", err)
      toast.error("Failed to update Round 2 configuration")
    } finally {
      setRound2Updating(false)
    }
  }

  const handleResetLeaderboard = async () => {
    if (!confirm("Are you sure you want to reset the leaderboard and clear all submissions?")) return
    setResettingLeaderboard(true)
    try {
      const res = await fetch("/api/admin/leaderboard/reset", {
        method: "POST",
      })
      if (res.ok) {
        toast.success("Leaderboard reset")
        fetchLeaderboard()
      } else {
        toast.error("Failed to reset leaderboard")
      }
    } catch (err) {
      console.error(err)
      toast.error("Failed to reset leaderboard")
    } finally {
      setResettingLeaderboard(false)
    }
  }

  // ── Send message ─────────────────────────────────────────────────────────
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!messageContent.trim()) return
    setMessageSending(true)

    const res = await fetch("/api/admin/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teamId: messageTarget,
        content: messageContent.trim(),
      }),
    })

    if (res.ok) {
      toast.success(
        messageTarget === "all"
          ? "Broadcast sent to all teams."
          : "Message sent to selected team."
      )
      setMessageContent("")
    } else {
      toast.error("Failed to send message.")
    }
    setMessageSending(false)
  }

  // ── Logout ────────────────────────────────────────────────────────────────
  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" })
    router.push("/masterchef/login")
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "competition", label: "Competition", icon: <Play className="h-4 w-4" /> },
    { id: "leaderboard", label: "Leaderboard", icon: <Trophy className="h-4 w-4" /> },
    { id: "messaging", label: "Messaging", icon: <MessageSquare className="h-4 w-4" /> },
    { id: "coding", label: "Coding Problems", icon: <Code2 className="h-4 w-4" /> },
    { id: "submissions", label: "Submissions", icon: <FileText className="h-4 w-4" /> },
  ]

  const formatDateTime = (value: string | null | undefined) => {
    if (!value) return "-"
    return new Date(value).toLocaleString()
  }

  const formatSubmissionTime = (value: string | null | undefined) => {
    if (!value) return "-"

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "-"

    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
  }

  const formatExecutionTime = (value: number | null | undefined) => {
    if (value == null) return "-"
    if (value < 1000) return `${value} ms`
    return `${(value / 1000).toFixed(3)} s`
  }

  const leaderboardRows = [...teams].sort((a, b) => {
    if (leaderboardRound === "round1") {
      const totalA = (a.round1_score ?? 0) - (a.round1_penalties ?? 0)
      const totalB = (b.round1_score ?? 0) - (b.round1_penalties ?? 0)
      const totalDiff = totalB - totalA
      if (totalDiff !== 0) return totalDiff

      const penaltyDiff = (a.round1_penalties ?? 0) - (b.round1_penalties ?? 0)
      if (penaltyDiff !== 0) return penaltyDiff
      return a.team_name.localeCompare(b.team_name)
    }

    const scoreDiff = (b.round2_score ?? 0) - (a.round2_score ?? 0)
    if (scoreDiff !== 0) return scoreDiff

    const penaltyDiff = (a.round2_penalties ?? 0) - (b.round2_penalties ?? 0)
    if (penaltyDiff !== 0) return penaltyDiff

    return a.team_name.localeCompare(b.team_name)
  })

  const submissionTeams = useMemo(
    () =>
      [...teams].sort((a, b) => {
        return a.team_name.localeCompare(b.team_name)
      }),
    [teams]
  )

  const selectedTeam = submissionTeams.find((team) => team.id === selectedSubmissionTeamId) ?? null

  const fetchSubmissionsForTeam = useCallback(
    async (teamId: string, round: SubmissionsRound) => {
      setSubmissionsLoading(true)
      setExpandedRound2SubmissionId(null)

      try {
        if (round === "round1") {
          const res = await fetch(
            `/api/admin/round1/submissions?teamId=${encodeURIComponent(teamId)}`
          )

          if (res.ok) {
            const data = await res.json()
            setRound1Submissions(Array.isArray(data.submissions) ? data.submissions : [])
            setRound2Submissions([])
          } else {
            setRound1Submissions([])
            toast.error("Failed to load Round 1 submissions")
          }
          return
        }

        const res = await fetch(
          `/api/admin/coding/submissions?teamId=${encodeURIComponent(teamId)}`
        )

        if (res.ok) {
          const data = await res.json()
          const normalized = Array.isArray(data) ? data : []
          const sorted = normalized.sort((a: Round2Submission, b: Round2Submission) => {
            const aTime = new Date(a.submission_timestamp).getTime() || 0
            const bTime = new Date(b.submission_timestamp).getTime() || 0
            return bTime - aTime
          })
          setRound2Submissions(sorted)
          setRound1Submissions([])
        } else {
          setRound2Submissions([])
          toast.error("Failed to load Round 2 submissions")
        }
      } finally {
        setSubmissionsLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    if (!selectedSubmissionTeamId) return
    fetchSubmissionsForTeam(selectedSubmissionTeamId, submissionsRound)
  }, [selectedSubmissionTeamId, submissionsRound, fetchSubmissionsForTeam])

  return (
    <div className="min-h-svh bg-gray-950 text-gray-100">
      {/* Sticky header */}
      <header className="sticky top-0 z-50 border-b border-green-500/20 bg-black/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Terminal className="h-5 w-5 text-green-400" />
            <span className="font-mono font-bold text-green-400">
              GAME MASTER PANEL
            </span>
            <span
              className={`ml-2 rounded-full px-2 py-0.5 font-mono text-xs font-semibold ${
                stateLoading
                  ? "bg-gray-800 text-gray-500"
                  : competitionStarted
                    ? "bg-green-500/20 text-green-400 ring-1 ring-green-500/40"
                    : "bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/40"
              }`}
            >
              {stateLoading
                ? "LOADING"
                : competitionStarted
                  ? "● LIVE"
                  : "● WAITING"}
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="gap-2 font-mono text-xs text-gray-500 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>

        {/* Tab bar */}
        <div className="mx-auto flex max-w-6xl gap-1 px-4 pb-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 border-b-2 px-4 py-2.5 font-mono text-sm transition-colors ${
                activeTab === tab.id
                  ? "border-green-400 text-green-400"
                  : "border-transparent text-gray-500 hover:text-gray-300"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* ── COMPETITION TAB ───────────────────────────────────────── */}
        {activeTab === "competition" && (
          <div className="flex flex-col gap-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                <h2 className="mb-1 font-mono text-sm uppercase tracking-widest text-gray-500">
                  Round 1 Controls
                </h2>
                <p className="mb-5 text-sm text-gray-400">
                  Start or stop MCQ round access for all teams.
                </p>

                <div className="mb-5 rounded-lg border border-gray-800 bg-black/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Status
                  </p>
                  <p className={`mt-2 text-2xl font-bold ${competitionStarted ? "text-green-400" : "text-amber-400"}`}>
                    {competitionStarted ? "Started" : "Not Started"}
                  </p>
                </div>

                <div className="mb-5 rounded-lg border border-gray-800 bg-black/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Start Time
                  </p>
                  <p className="mt-2 font-mono text-sm text-gray-300">{formatDateTime(competitionStartTime)}</p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Button
                    onClick={() => {
                      if (!competitionStarted) {
                        handleToggleCompetition()
                      }
                    }}
                    disabled={competitionLoading || stateLoading || competitionStarted}
                    className="gap-2 border border-green-500/40 bg-green-500/10 text-green-400 hover:bg-green-500/20"
                  >
                    {competitionLoading && !competitionStarted ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    Start
                  </Button>
                  <Button
                    onClick={() => {
                      if (competitionStarted) {
                        handleToggleCompetition()
                      }
                    }}
                    disabled={competitionLoading || stateLoading || !competitionStarted}
                    className="gap-2 border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                  >
                    {competitionLoading && competitionStarted ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
                    Stop
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                <h2 className="mb-1 font-mono text-sm uppercase tracking-widest text-gray-500">
                  Round 2 Controls
                </h2>
                <p className="mb-5 text-sm text-gray-400">
                  Start or stop coding round access and review duration.
                </p>

                <div className="mb-5 rounded-lg border border-gray-800 bg-black/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Status
                  </p>
                  <p className={`mt-2 text-2xl font-bold ${round2Config?.is_started ? "text-green-400" : "text-amber-400"}`}>
                    {round2Loading ? "Loading..." : round2Config?.is_started ? "Started" : "Not Started"}
                  </p>
                </div>

                <div className="mb-5 rounded-lg border border-gray-800 bg-black/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Duration
                  </p>
                  <p className="mt-2 font-mono text-sm text-gray-300">
                    {round2Config?.duration_minutes ? `${round2Config.duration_minutes} minutes` : "-"}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Button
                    onClick={() => {
                      if (!round2Config?.is_started) {
                        updateRound2Config({ is_started: true })
                      }
                    }}
                    disabled={round2Loading || round2Updating || Boolean(round2Config?.is_started)}
                    className="gap-2 border border-green-500/40 bg-green-500/10 text-green-400 hover:bg-green-500/20"
                  >
                    {round2Updating && !round2Config?.is_started ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    Start
                  </Button>
                  <Button
                    onClick={() => {
                      if (round2Config?.is_started) {
                        updateRound2Config({ is_started: false })
                      }
                    }}
                    disabled={round2Loading || round2Updating || !round2Config?.is_started}
                    className="gap-2 border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                  >
                    {round2Updating && round2Config?.is_started ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
                    Stop
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
              <h3 className="mb-1 font-mono text-sm uppercase tracking-widest text-gray-500">
                Leaderboard Control
              </h3>
              <p className="mb-4 text-sm text-gray-400">
                Reset scores and submissions when preparing a fresh competition run.
              </p>
              <Button
                variant="destructive"
                onClick={handleResetLeaderboard}
                disabled={resettingLeaderboard}
                className="w-full gap-2 font-mono text-sm"
              >
                {resettingLeaderboard ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reset Leaderboard"}
              </Button>
            </div>
          </div>
        )}

        {/* ── LEADERBOARD TAB ───────────────────────────────────────── */}
        {activeTab === "leaderboard" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500">
                Leaderboard — {teams.length} teams
              </h2>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={leaderboardRound === "round1" ? "default" : "outline"}
                  onClick={() => setLeaderboardRound("round1")}
                  className="font-mono"
                >
                  Round 1
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={leaderboardRound === "round2" ? "default" : "outline"}
                  onClick={() => setLeaderboardRound("round2")}
                  className="font-mono"
                >
                  Round 2
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={fetchLeaderboard}
                  disabled={leaderboardLoading}
                  className="gap-2 font-mono text-xs text-gray-500 hover:text-green-400"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${leaderboardLoading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </Button>
              </div>
            </div>

            {leaderboardLoading ? (
              <div className="rounded-xl border border-gray-800 bg-gray-900 p-12 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-gray-500 mx-auto mb-3" />
                <p className="text-sm text-gray-400">Loading leaderboard...</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-800 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                      <th className="px-4 py-3 w-12">Rank</th>
                      <th className="px-4 py-3">Team</th>
                      {leaderboardRound === "round1" ? (
                        <>
                          <th className="px-4 py-3 text-right">Received Score</th>
                          <th className="px-4 py-3 text-right">Penalties</th>
                          <th className="px-4 py-3 text-right">Total Score</th>
                        </>
                      ) : (
                        <>
                          <th className="px-4 py-3 text-right">Round 2 Score</th>
                          <th className="px-4 py-3 text-right">Round 2 Penalties</th>
                          <th className="px-4 py-3 text-right">Total Score</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboardRows.map((team, index) => {
                      const round1Total = (team.round1_score ?? 0) - (team.round1_penalties ?? 0)
                      const round2Total = (team.round2_score ?? 0) - (team.round2_penalties ?? 0)

                      return (
                      <tr
                        key={team.id}
                        className="border-b border-gray-800/50 transition-colors hover:bg-gray-800/30"
                      >
                        <td className="px-4 py-3 font-mono text-gray-500">
                          #{index + 1}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-100">
                          <div>{team.team_name}</div>
                          <div className="text-xs text-gray-500">{team.college_name}</div>
                        </td>
                        {leaderboardRound === "round1" ? (
                          <>
                            <td className="px-4 py-3 text-right font-mono font-bold text-green-400">{team.round1_score ?? 0}</td>
                            <td className="px-4 py-3 text-right font-mono text-red-400/70">{team.round1_penalties ?? 0}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-primary">{round1Total}</td>
                          </>
                        ) : (
                          <>
                            <td className="px-4 py-3 text-right font-mono font-bold text-teal-400">{team.round2_score ?? 0}</td>
                            <td className="px-4 py-3 text-right font-mono text-red-400/70">{team.round2_penalties ?? 0}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-primary">{round2Total}</td>
                          </>
                        )}
                      </tr>
                    )})}

                    {teams.length === 0 && !leaderboardLoading && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-12 text-center font-mono text-sm text-gray-600"
                        >
                          No teams registered yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── SUBMISSIONS TAB ───────────────────────────────────────── */}
        {activeTab === "submissions" && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500">
                Submissions Monitoring
              </h2>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={submissionsRound === "round1" ? "default" : "outline"}
                  onClick={() => setSubmissionsRound("round1")}
                  className="font-mono"
                >
                  Round 1
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={submissionsRound === "round2" ? "default" : "outline"}
                  onClick={() => setSubmissionsRound("round2")}
                  className="font-mono"
                >
                  Round 2
                </Button>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
              <div className="rounded-xl border border-gray-800 bg-gray-900">
                <div className="border-b border-gray-800 px-4 py-3 font-mono text-xs uppercase tracking-wider text-gray-500">
                  Teams
                </div>
                <div className="max-h-[640px] overflow-auto">
                  {submissionTeams.length === 0 ? (
                    <div className="px-4 py-10 text-center text-sm text-gray-500">No teams available.</div>
                  ) : (
                    submissionTeams.map((team) => {
                      const isSelected = selectedSubmissionTeamId === team.id
                      return (
                        <button
                          key={team.id}
                          onClick={() => {
                            setSelectedSubmissionTeamId(team.id)
                          }}
                          className={`w-full border-b border-gray-800/60 px-4 py-3 text-left transition-colors ${
                            isSelected ? "bg-green-500/10" : "hover:bg-gray-800/40"
                          }`}
                        >
                          <div className="font-medium text-gray-100">{team.team_name}</div>
                          <div className="text-xs text-gray-500">{team.college_name}</div>
                        </button>
                      )
                    })
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
                <div className="border-b border-gray-800 px-4 py-3 text-sm text-gray-300">
                  {selectedTeam
                    ? `${selectedTeam.team_name} — ${selectedTeam.college_name}`
                    : "Select a team to view submissions"}
                </div>

                {submissionsLoading ? (
                  <div className="py-16 text-center text-muted-foreground">Loading submissions...</div>
                ) : !selectedSubmissionTeamId ? (
                  <div className="py-16 text-center text-muted-foreground">Choose a team from the left.</div>
                ) : submissionsRound === "round1" ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                        <th className="px-4 py-3">Question ID</th>
                        <th className="px-4 py-3">Selected Option</th>
                        <th className="px-4 py-3">Is Correct</th>
                        <th className="px-4 py-3">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {round1Submissions.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-12 text-center text-muted-foreground">
                            No Round 1 submissions for this team.
                          </td>
                        </tr>
                      ) : (
                        round1Submissions.map((submission) => (
                          <tr key={submission.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                            <td className="px-4 py-3 font-mono">{submission.question_id}</td>
                            <td className="px-4 py-3">{submission.selected_option}</td>
                            <td className="px-4 py-3">
                              <span className={submission.is_correct ? "text-green-400" : "text-red-400"}>
                                {submission.is_correct ? "Yes" : "No"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(submission.created_at)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                        <th className="px-4 py-3">Problem</th>
                        <th className="px-4 py-3">Language</th>
                        <th className="px-4 py-3">Passed</th>
                        <th className="px-4 py-3">Execution</th>
                        <th className="px-4 py-3">Score</th>
                        <th className="px-4 py-3">Submission Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {round2Submissions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-muted-foreground">
                            No Round 2 submissions for this team.
                          </td>
                        </tr>
                      ) : (
                        round2Submissions.map((submission) => (
                          <Fragment key={submission.id}>
                            <tr
                              className="cursor-pointer border-b border-gray-800/50 transition-colors hover:bg-gray-800/30"
                              onClick={() =>
                                setExpandedRound2SubmissionId((prev) =>
                                  prev === submission.id ? null : submission.id
                                )
                              }
                            >
                              <td className="px-4 py-3">
                                <div className="font-medium text-gray-100">
                                  {submission.coding_problem?.title ?? "Unknown problem"}
                                </div>
                                <div className="text-xs font-mono text-gray-500">
                                  {submission.problem_id}
                                </div>
                              </td>
                              <td className="px-4 py-3">{submission.programming_language}</td>
                              <td className="px-4 py-3 font-mono">{submission.test_cases_passed}/{submission.total_test_cases}</td>
                              <td className="px-4 py-3 font-mono">{formatExecutionTime(submission.execution_time_ms)}</td>
                              <td className="px-4 py-3 font-mono font-semibold text-green-400">{submission.score}</td>
                              <td className="px-4 py-3 text-xs text-gray-400">{formatSubmissionTime(submission.submission_timestamp)}</td>
                            </tr>
                            {expandedRound2SubmissionId === submission.id && (
                              <tr className="border-b border-gray-800/50 bg-black/30">
                                <td colSpan={6} className="px-4 py-3">
                                  <div className="mb-2 flex items-center justify-between text-xs text-gray-400">
                                    <span className="font-mono uppercase tracking-wide">Source Code</span>
                                    <span>{submission.status}</span>
                                  </div>
                                  <pre className="max-h-[320px] overflow-auto whitespace-pre rounded border border-gray-800 bg-black/40 p-3 text-xs font-mono text-gray-200">
                                    {submission.source_code}
                                  </pre>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── MESSAGING TAB ─────────────────────────────────────────── */}
        {activeTab === "messaging" && (
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-8">
            <h2 className="mb-1 font-mono text-sm uppercase tracking-widest text-gray-500">
              Send Message
            </h2>
            <p className="mb-6 text-sm text-gray-400">
              Messages appear as a popup notification on the team's screen. This works for both Round 1 and Round 2. Use 📢 to broadcast to all active teams or message an individual team.
            </p>

            <form onSubmit={handleSendMessage} className="flex flex-col gap-5">
              <div className="grid gap-2">
                <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                  Recipient
                </Label>
                <select
                  value={messageTarget}
                  onChange={(e) => setMessageTarget(e.target.value)}
                  className="rounded-md border border-gray-700 bg-gray-800 px-3 py-2 font-mono text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500/50"
                >
                  <option value="all">📢 All Teams (Broadcast)</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.team_name} — {team.college_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2">
                <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                  Message
                </Label>
                <Textarea
                  value={messageContent}
                  onChange={(e) => setMessageContent(e.target.value)}
                  placeholder="Type your message here..."
                  rows={4}
                  required
                  className="resize-none border-gray-700 bg-gray-800 text-gray-200 placeholder:text-gray-600 focus-visible:ring-green-500/50"
                />
              </div>

              <Button
                type="submit"
                disabled={messageSending || !messageContent.trim()}
                className="gap-2 border border-green-500/40 bg-green-500/10 font-mono text-green-400 hover:bg-green-500/20 disabled:opacity-40"
              >
                {messageSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {messageTarget === "all" ? "Broadcast to All Teams" : "Send to Team"}
              </Button>
            </form>
          </div>
        )}

        {/* ── CODING PROBLEMS TAB ─────────────────────────────────────────── */}
        {activeTab === "coding" && (
          <AdminCodingProblems />
        )}
      </main>
    </div>
  )
}
