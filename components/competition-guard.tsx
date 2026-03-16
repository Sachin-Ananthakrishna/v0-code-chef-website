"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import { usePathname } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Maximize } from "lucide-react"

export function CompetitionGuard() {
  const pathname = usePathname()
  // Only enforce anti-cheat rules on actual competition pages, not on the intro video or rules page
  const isCompetitionActive = pathname !== "/dashboard/rules" && pathname !== "/dashboard/intro"
  const [penaltyModalOpen, setPenaltyModalOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fullscreenAvailable, setFullscreenAvailable] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [activeRound, setActiveRound] = useState<"round1" | "round2" | "none">("none")
  const lastPenaltyTime = useRef(0)
  const applyingPenalty = useRef(false)

  // Get current user
  useEffect(() => {
    const getUser = async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) setUserId(user.id)
    }
    getUser()
  }, [])

  // Keep local round state in sync so penalties apply to the active round.
  useEffect(() => {
    let mounted = true

    const loadRoundState = async () => {
      try {
        const res = await fetch("/api/competition/state", { cache: "no-store" })
        if (!res.ok) return
        const data = await res.json()
        if (mounted) {
          setActiveRound(data.activeRound ?? "none")
        }
      } catch {
        // Ignore transient polling failures.
      }
    }

    loadRoundState()
    const interval = setInterval(loadRoundState, 5000)
    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [])

  // Disable right-click
  useEffect(() => {
    const prevent = (e: MouseEvent) => e.preventDefault()
    document.addEventListener("contextmenu", prevent)
    return () => document.removeEventListener("contextmenu", prevent)
  }, [])

  // Track fullscreen availability and state
  useEffect(() => {
    setFullscreenAvailable(!!document.fullscreenEnabled)
    setIsFullscreen(!!document.fullscreenElement)
    const onChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const requestFullscreen = () => {
    document.documentElement.requestFullscreen().catch(() => {})
  }

  // Apply a -2 point penalty and show the warning modal.
  // Debounced to 3 seconds so simultaneous events (blur + visibilitychange) 
  // only trigger one penalty.
  const applyPenalty = useCallback(async () => {
    if (activeRound === "none") return

    const now = Date.now()
    if (applyingPenalty.current || now - lastPenaltyTime.current < 3000) return
    applyingPenalty.current = true
    lastPenaltyTime.current = now
    setPenaltyModalOpen(true)

    if (userId) {
      try {
        const supabase = createClient()
        const { error: leaderboardRowError } = await supabase
          .from("leaderboard")
          .upsert(
            {
              team_id: userId,
              round1_score: 0,
              round1_penalties: 0,
              round2_score: 0,
              round2_penalties: 0,
            },
            { onConflict: "team_id" }
          )

        if (leaderboardRowError) {
          throw leaderboardRowError
        }

        const { data: leaderboardEntry } = await supabase
          .from("leaderboard")
          .select("round1_score, round1_penalties, round2_score, round2_penalties")
          .eq("team_id", userId)
          .single()

        if (leaderboardEntry) {
          const scoreColumn = activeRound === "round2" ? "round2_score" : "round1_score"
          const penaltiesColumn = activeRound === "round2" ? "round2_penalties" : "round1_penalties"
          const currentScore = (leaderboardEntry as any)[scoreColumn] ?? 0
          const currentPenalties = (leaderboardEntry as any)[penaltiesColumn] ?? 0

          await supabase
            .from("leaderboard")
            .update({
              [scoreColumn]: Math.max(0, currentScore - 2),
              [penaltiesColumn]: currentPenalties + 1,
            })
            .eq("id", userId)
        }
      } catch {
        // silently fail — avoid blocking user if backend update fails
      }
    }

    applyingPenalty.current = false
  }, [userId, activeRound])

  // Tab switch or browser minimize — only penalise on active competition pages
  useEffect(() => {
    if (!isCompetitionActive) return
    const onVisibilityChange = () => {
      if (document.hidden) applyPenalty()
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => document.removeEventListener("visibilitychange", onVisibilityChange)
  }, [applyPenalty, isCompetitionActive])

  // Application switch / window focus loss — only penalise on active competition pages
  useEffect(() => {
    if (!isCompetitionActive) return
    const onBlur = () => applyPenalty()
    window.addEventListener("blur", onBlur)
    return () => window.removeEventListener("blur", onBlur)
  }, [applyPenalty, isCompetitionActive])

  return (
    <>
      {/* Full-screen prompt — only shown on competition pages (rules page has its own UI) */}
      {isCompetitionActive && fullscreenAvailable && !isFullscreen && (
        <div className="fixed top-0 left-0 right-0 z-[200] flex items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-950/85 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2 text-sm text-amber-300">
            <Maximize className="h-4 w-4 flex-shrink-0" />
            <span className="font-medium">
              Competition mode — enter full screen for the best experience.
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={requestFullscreen}
            className="h-7 flex-shrink-0 border-amber-500/50 text-xs text-amber-300 hover:bg-amber-500/15 hover:text-amber-200"
          >
            Enter Full Screen
          </Button>
        </div>
      )}

      {/* Penalty warning modal — cannot be dismissed by clicking outside or pressing Escape */}
      <Dialog open={penaltyModalOpen} onOpenChange={setPenaltyModalOpen}>
        <DialogContent
          className="sm:max-w-sm border-red-500/30 bg-card"
          showCloseButton={false}
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 ring-1 ring-red-500/30">
              <AlertTriangle className="h-7 w-7 text-red-400" />
            </div>
            <DialogTitle className="text-center text-xl text-foreground">
              Focus Lost
            </DialogTitle>
            <DialogDescription className="text-center text-muted-foreground">
              You left the competition window. A penalty has been applied.
            </DialogDescription>
          </DialogHeader>

          <div className="my-2 rounded-lg bg-red-500/10 px-4 py-4 text-center ring-1 ring-red-500/20">
            <span className="text-2xl font-bold text-red-400">−2 points</span>
            <p className="mt-1 text-xs text-muted-foreground">
              Repeated violations will further reduce your score.
            </p>
          </div>

          <Button className="w-full" onClick={() => setPenaltyModalOpen(false)}>
            Resume Competition
          </Button>
        </DialogContent>
      </Dialog>
    </>
  )
}
