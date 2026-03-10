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
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { AdminCodingProblems } from "@/components/admin/CodingProblems"

interface Team {
  id: string
  team_name: string
  college_name: string
  score: number
  penalties: number | null
}

type Tab = "competition" | "leaderboard" | "messaging" | "coding"

export default function AdminDashboardPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<Tab>("competition")

  // Competition state
  const [competitionStarted, setCompetitionStarted] = useState(false)
  const [competitionLoading, setCompetitionLoading] = useState(false)
  const [stateLoading, setStateLoading] = useState(true)

  // Leaderboard
  const [teams, setTeams] = useState<Team[]>([])
  const [leaderboardLoading, setLeaderboardLoading] = useState(false)
  const [adjusting, setAdjusting] = useState<string | null>(null)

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

  // ── Fetch leaderboard ────────────────────────────────────────────────────
  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true)
    const res = await fetch("/api/admin/leaderboard")
    if (res.ok) {
      const data = await res.json()
      setTeams(data)
    }
    setLeaderboardLoading(false)
  }, [])

  useEffect(() => {
    fetchCompetitionState()
    fetchLeaderboard()
  }, [fetchCompetitionState, fetchLeaderboard])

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
      setCompetitionStarted(next)
      toast.success(next ? "Competition started!" : "Competition stopped.")
    } else {
      toast.error("Failed to update competition state.")
    }
    setCompetitionLoading(false)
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
      const { score } = await res.json()
      setTeams((prev) =>
        prev.map((t) => (t.id === teamId ? { ...t, score } : t))
      )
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

            <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                    <th className="px-4 py-3 w-12">Rank</th>
                    <th className="px-4 py-3">Team</th>
                    <th className="px-4 py-3">College</th>
                    <th className="px-4 py-3 text-right">Score</th>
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
                        {team.score}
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
                        colSpan={6}
                        className="px-4 py-12 text-center font-mono text-sm text-gray-600"
                      >
                        No teams registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── MESSAGING TAB ─────────────────────────────────────────── */}
        {activeTab === "messaging" && (
          <div className="flex flex-col gap-6">
            <div className="rounded-xl border border-gray-800 bg-gray-900 p-8">
              <h2 className="mb-1 font-mono text-sm uppercase tracking-widest text-gray-500">
                Send Message
              </h2>
              <p className="mb-6 text-sm text-gray-400">
                Messages appear as a popup notification on the team&apos;s
                screen. Broadcast messages go to all currently active teams.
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
                    placeholder="Type your message here…"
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
