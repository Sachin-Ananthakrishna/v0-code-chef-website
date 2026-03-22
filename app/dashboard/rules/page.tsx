"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  Maximize,
  ChefHat,
  ShieldAlert,
  Smartphone,
  BookOpen,
  Users,
  Eye,
  Gavel,
  CheckCircle2,
  Monitor,
  Loader2,
  Clock,
} from "lucide-react"

const rules = [
  {
    icon: ShieldAlert,
    title: "No AI, Books, Notes or Devices",
    description:
      "Usage of AI tools, reference books, printed notes, or mobile phones during the competition is strictly prohibited.",
  },
  {
    icon: Monitor,
    title: "Stay in Full Screen",
    description:
      "Your browser must remain in full-screen mode throughout the competition. Exiting full screen is considered a violation.",
  },
  {
    icon: Smartphone,
    title: "No Tab Switching",
    description:
      "Switching browser tabs, minimizing the window, or leaving the competition window will automatically trigger a penalty of −2 points per occurrence.",
  },
  {
    icon: Users,
    title: "No Collaboration Between Teams",
    description:
      "Communicating with or copying answers from other teams is strictly forbidden. Violations may result in additional point deductions or disqualification.",
  },
  {
    icon: Eye,
    title: "Be Ethical & a Good Sport",
    description:
      "Compete with honesty and integrity. Respect fellow participants and the organizers at all times.",
  },
  {
    icon: BookOpen,
    title: "Follow All Rules",
    description:
      "Participants are expected to adhere to all competition rules. Failure to comply may result in penalties or disqualification.",
  },
  {
    icon: Gavel,
    title: "Judges' & Organizers' Decisions Are Final",
    description:
      "All decisions made by the judges and event organizers are final, conclusive, and binding. No disputes or appeals will be entertained.",
  },
]

export default function RulesPage() {
  const router = useRouter()
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fullscreenSupported, setFullscreenSupported] = useState(true)
  const [activeRound, setActiveRound] = useState<"round1" | "round2" | "none">("none")
  const [competitionChecked, setCompetitionChecked] = useState(false)

  // Fetch and poll round state
  const fetchState = useCallback(async () => {
    try {
      const response = await fetch("/api/competition/state", { cache: "no-store" })
      if (!response.ok) return
      const data = await response.json()
      setActiveRound(data.activeRound ?? "none")
      setCompetitionChecked(true)
    } catch {
      // Ignore transient polling failures.
    }
  }, [])

  useEffect(() => {
    fetchState()
    const interval = setInterval(fetchState, 3000)
    return () => clearInterval(interval)
  }, [fetchState])

  useEffect(() => {
    setFullscreenSupported(!!document.fullscreenEnabled)
    setIsFullscreen(!!document.fullscreenElement)

    const onChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
    }
  }

  const handleStart = () => {
    if (activeRound === "round2") {
      router.push("/dashboard/coding")
      return
    }

    router.push("/dashboard")
  }

  const canStart = (isFullscreen || !fullscreenSupported) && activeRound !== "none"

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 pb-24">
      {/* Header */}
      <div className="mb-10 text-center">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 ring-2 ring-primary/30">
          <ChefHat className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Competition Rules
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground leading-relaxed">
          Please read all rules carefully before you begin. By starting the
          competition you agree to abide by these rules.
        </p>
      </div>

      {/* Rules list */}
      <div className="flex flex-col gap-4">
        {rules.map((rule, index) => {
          const Icon = rule.icon
          return (
            <div
              key={index}
              className="glass flex items-start gap-4 rounded-xl p-5"
            >
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <h3 className="font-semibold text-foreground">{rule.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {rule.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Action bar — sticky at the bottom */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/30 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4">
          {/* Fullscreen status indicator */}
          <div className="flex items-center gap-2 text-sm">
            {activeRound === "none" && competitionChecked ? (
              <>
                <Clock className="h-4 w-4 text-orange-400 animate-pulse" />
                <span className="text-orange-400 font-medium hidden sm:inline">
                  Waiting for competition to start...
                </span>
                <span className="text-orange-400 font-medium sm:hidden">
                  Waiting...
                </span>
              </>
            ) : isFullscreen ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                <span className="text-green-400 font-medium">Full screen active</span>
              </>
            ) : (
              <>
                <Maximize className="h-4 w-4 text-amber-400" />
                <span className="text-amber-400 font-medium hidden sm:inline">
                  Enter full screen to start
                </span>
                <span className="text-amber-400 font-medium sm:hidden">
                  Full screen required
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Full screen button — only show if not already in fullscreen */}
            {!isFullscreen && fullscreenSupported && (
              <Button
                variant="outline"
                onClick={handleFullscreen}
                className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10 hover:text-amber-200 gap-2"
              >
                <Maximize className="h-4 w-4" />
                Go Full Screen
              </Button>
            )}

            {/* Start button */}
            <Button
              onClick={handleStart}
              disabled={!canStart}
              className="gap-2 font-semibold bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed"
            >
              {!competitionChecked ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ChefHat className="h-4 w-4" />
              )}
              {!competitionChecked
                ? "Checking..."
                : activeRound === "none"
                  ? "Waiting for competition..."
                  : canStart
                    ? activeRound === "round2"
                      ? "Start Round 2"
                      : "Start Cooking"
                    : "Go Full Screen to Start"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
