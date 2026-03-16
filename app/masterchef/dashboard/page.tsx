"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Terminal,
  LogOut,
  Play,
  Square,
  RefreshCw,
  Trophy,
  MessageSquare,
  Plus,
  Minus,
  Send,
  ChevronUp,
  ChevronDown,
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

interface Submission {
  id: string
  team_id: string
  team: {
    id: string
    team_name: string
    college_name: string
  }
  problem_id: string
  coding_problems: {
    id: string
    title: string
  }
  programming_language: string
  status: string
  score: number
  submission_timestamp: string
  source_code: string
}

type Tab = "competition" | "leaderboard" | "messaging" | "coding" | "submissions"

export default function AdminDashboardPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<Tab>("competition")

  // Competition state (Round 1)
  const [competitionStarted, setCompetitionStarted] = useState(false)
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
  const [adjusting, setAdjusting] = useState<string | null>(null)

  // Submissions
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [submissionsLoading, setSubmissionsLoading] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null)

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

  // ── Fetch submissions ───────────────────────────────────────────────────
  const fetchSubmissions = useCallback(async () => {
    setSubmissionsLoading(true)
    const res = await fetch("/api/admin/coding/submissions")
    if (res.ok) {
      const data = await res.json()
      setSubmissions(data)
    }
    setSubmissionsLoading(false)
  }, [])

  useEffect(() => {
    fetchCompetitionState()
    fetchRound2Config()
    fetchLeaderboard()
    fetchSubmissions()
  }, [fetchCompetitionState, fetchRound2Config, fetchLeaderboard, fetchSubmissions])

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

  // ── Adjust score ─────────────────────────────────────────────────────────
  const adjustScore = async (teamId: string, delta: number) => {
    setAdjusting(teamId + delta)
    const res = await fetch("/api/admin/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId, delta }),
    })
    if (res.ok) {
      await fetchLeaderboard()
    } else {
      toast.error("Failed to update score.")
    }
    setAdjusting(null)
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
            <div className="rounded-xl border border-gray-800 bg-gray-900 p-8">
              <h2 className="mb-1 font-mono text-sm uppercase tracking-widest text-gray-500">
                Competition Control
              </h2>
              <p className="mb-6 text-sm text-gray-400">
                Teams can watch the intro and read the rules at any time. They
                cannot enter Round 1 until you click Start.
              </p>

              <div
                className={`mb-8 rounded-lg border p-6 text-center ${
                  competitionStarted
                    ? "border-green-500/30 bg-green-950/30"
                    : "border-amber-500/30 bg-amber-950/20"
                }`}
              >
                <p className="font-mono text-xs uppercase tracking-widest text-gray-500">
                  Current status
                </p>
                <p
                  className={`mt-2 text-3xl font-bold ${
                    competitionStarted ? "text-green-400" : "text-amber-400"
                  }`}
                >
                  {competitionStarted ? "COMPETITION LIVE" : "WAITING TO START"}
                </p>
              </div>

              <Button
                onClick={handleToggleCompetition}
                disabled={competitionLoading || stateLoading}
                className={`w-full gap-2 font-mono font-semibold ${
                  competitionStarted
                    ? "border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                    : "border border-green-500/40 bg-green-500/10 text-green-400 hover:bg-green-500/20"
                }`}
              >
                {competitionLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : competitionStarted ? (
                  <Square className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                {competitionStarted ? "Stop Competition" : "Start Competition"}
              </Button>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-900 p-8">
              <h2 className="mb-1 font-mono text-sm uppercase tracking-widest text-gray-500">
                Round 2 Control
              </h2>
              <p className="mb-6 text-sm text-gray-400">
                Configure Round 2 access and qualification rules for coding problems.
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-gray-800 bg-black/20 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Status
                  </p>
                  <p className="mt-2 text-2xl font-bold text-primary">
                    {round2Loading
                      ? "Loading..."
                      : round2Config?.is_started
                      ? "OPEN"
                      : "CLOSED"}
                  </p>
                </div>

                <div className="rounded-lg border border-gray-800 bg-black/20 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Qualifying Teams
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => {
                        const newVal = Math.max(0, (round2Config?.qualifying_teams ?? 0) - 1)
                        setRound2Config((prev) =>
                          prev ? { ...prev, qualifying_teams: newVal } : prev
                        )
                        updateRound2Config({ qualifying_teams: newVal })
                      }}
                      disabled={round2Loading || round2Updating || (round2Config?.qualifying_teams ?? 0) <= 0}
                      className="flex h-9 w-9 items-center justify-center rounded border border-red-500/30 bg-red-950/30 text-red-400 hover:bg-red-500/20 disabled:opacity-40"
                      aria-label="Decrease qualifying teams"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <Input
                      type="number"
                      min={0}
                      value={round2Config?.qualifying_teams ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value)
                        setRound2Config((prev) =>
                          prev ? { ...prev, qualifying_teams: val } : prev
                        )
                      }}
                      className="w-20 text-center"
                    />
                    <button
                      onClick={() => {
                        const newVal = (round2Config?.qualifying_teams ?? 0) + 1
                        setRound2Config((prev) =>
                          prev ? { ...prev, qualifying_teams: newVal } : prev
                        )
                        updateRound2Config({ qualifying_teams: newVal })
                      }}
                      disabled={round2Loading || round2Updating}
                      className="flex h-9 w-9 items-center justify-center rounded border border-green-500/30 bg-green-950/30 text-green-400 hover:bg-green-500/20 disabled:opacity-40"
                      aria-label="Increase qualifying teams"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <Button
                      size="sm"
                      disabled={round2Loading || round2Updating}
                      onClick={() =>
                        updateRound2Config({
                          qualifying_teams: round2Config?.qualifying_teams ?? 0,
                        })
                      }
                      className="gap-2 border border-green-500/40 bg-green-500/10 text-green-400 hover:bg-green-500/20"
                    >
                      {round2Updating ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Save"
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-400">
                    Toggle Round 2 open/closed state. When closed, teams cannot run or submit solutions.
                  </p>
                </div>
                <Button
                  onClick={() =>
                    updateRound2Config({
                      is_started: !round2Config?.is_started,
                    })
                  }
                  disabled={round2Loading || round2Updating}
                  className={`w-full sm:w-auto gap-2 font-mono font-semibold ${
                    round2Config?.is_started
                      ? "border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                      : "border border-green-500/40 bg-green-500/10 text-green-400 hover:bg-green-500/20"
                  }`}
                >
                  {round2Updating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : round2Config?.is_started ? (
                    <Square className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  {round2Config?.is_started ? "Close Round 2" : "Open Round 2"}
                </Button>
              </div>

              <div className="mt-4">
                <Button
                  variant="destructive"
                  onClick={handleResetLeaderboard}
                  disabled={resettingLeaderboard}
                  className="w-full gap-2 font-mono text-sm"
                >
                  {resettingLeaderboard ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Reset Leaderboard"
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ── LEADERBOARD TAB ───────────────────────────────────────── */}
        {activeTab === "leaderboard" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500">
                Leaderboard — {teams.length} teams
              </h2>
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
                      <th className="px-4 py-3">College</th>
                      <th className="px-4 py-3 text-right">R1</th>
                      <th className="px-4 py-3 text-right">R2</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Pen.</th>
                      <th className="px-4 py-3 text-center">Adjust</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teams.map((team, index) => (
                      <tr
                        key={team.id}
                        className="border-b border-gray-800/50 transition-colors hover:bg-gray-800/30"
                      >
                        <td className="px-4 py-3 font-mono text-gray-500">
                          #{index + 1}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-100">
                          {team.team_name}
                        </td>
                        <td className="px-4 py-3 text-gray-400">
                          {team.college_name}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-green-400">
                          {team.round1_score}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-teal-400">
                          {team.round2_score}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-primary">
                          {team.total_score}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-red-400/70">
                          {team.penalties ?? 0}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => adjustScore(team.id, -1)}
                              disabled={adjusting === team.id + (-1)}
                              className="flex h-7 w-7 items-center justify-center rounded border border-red-500/30 bg-red-950/30 text-red-400 hover:bg-red-500/20 disabled:opacity-40"
                              aria-label={`Decrease ${team.team_name} score`}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => adjustScore(team.id, 1)}
                              disabled={adjusting === team.id + 1}
                              className="flex h-7 w-7 items-center justify-center rounded border border-green-500/30 bg-green-950/30 text-green-400 hover:bg-green-500/20 disabled:opacity-40"
                              aria-label={`Increase ${team.team_name} score`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {teams.length === 0 && !leaderboardLoading && (
                      <tr>
                        <td
                          colSpan={8}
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
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500">
                Submissions — {submissions.length}
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchSubmissions}
                disabled={submissionsLoading}
                className="gap-2 font-mono text-xs text-gray-500 hover:text-green-400"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${submissionsLoading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                    <th className="px-4 py-3">When</th>
                    <th className="px-4 py-3">Team</th>
                    <th className="px-4 py-3">Problem</th>
                    <th className="px-4 py-3">Lang</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="px-4 py-3 text-right">Status</th>
                    <th className="px-4 py-3 text-center">Code</th>
                  </tr>
                </thead>
                <tbody>
                  {submissionsLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground">
                        Loading submissions...
                      </td>
                    </tr>
                  ) : submissions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground">
                        No submissions yet.
                      </td>
                    </tr>
                  ) : (
                    submissions.map((submission) => (
                      <tr
                        key={submission.id}
                        className="border-b border-gray-800/50 hover:bg-gray-800/30"
                      >
                        <td className="px-4 py-3 font-mono text-xs text-gray-400">
                          {new Date(submission.submission_timestamp).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-100">
                            {submission.team.team_name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {submission.team.college_name}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {submission.coding_problems?.title ?? "Unknown"}
                        </td>
                        <td className="px-4 py-3">{submission.programming_language}</td>
                        <td className="px-4 py-3 text-right font-mono text-green-400">
                          {submission.score}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-sm text-muted-foreground">
                          {submission.status}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedSubmission(submission)}
                            className="font-mono text-xs"
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* View code modal */}
            <Dialog
              open={!!selectedSubmission}
              onOpenChange={(open) => {
                if (!open) setSelectedSubmission(null)
              }}
            >
              <DialogContent className="bg-gray-900 border-gray-800 max-w-3xl">
                <DialogHeader>
                  <DialogTitle className="text-gray-100">
                    Submission Code
                  </DialogTitle>
                  <DialogDescription className="text-gray-400">
                    {selectedSubmission?.team.team_name} — {selectedSubmission?.coding_problems?.title}
                  </DialogDescription>
                </DialogHeader>
                <div className="rounded-lg bg-black/30 p-4 text-xs font-mono overflow-auto max-h-[60vh]">
                  <pre className="whitespace-pre-wrap">{selectedSubmission?.source_code}</pre>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button onClick={() => setSelectedSubmission(null)}>
                    Close
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {/* ── MESSAGING TAB ─────────────────────────────────────────── */}
        {activeTab === "messaging" && (
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-8">
            <h2 className="mb-1 font-mono text-sm uppercase tracking-widest text-gray-500">
              Send Message
            </h2>
            <p className="mb-6 text-sm text-gray-400">
              Messages appear as a popup notification on the team's screen. Use 📢 to broadcast to all active teams or message an individual team.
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
