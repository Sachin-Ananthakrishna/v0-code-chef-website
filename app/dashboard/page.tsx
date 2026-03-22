"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { questions } from "@/lib/questions"
import { Button } from "@/components/ui/button"
import { EasterEggModal } from "@/components/easter-egg-modal"
import { toast } from "sonner"
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Circle,
} from "lucide-react"

const ROUND1_DURATION_SECONDS = 30 * 60

export default function DashboardPage() {
  const router = useRouter()
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<number, boolean>>({})
  const [answerResults, setAnswerResults] = useState<Record<number, boolean>>({})
  const [submittingQuestionId, setSubmittingQuestionId] = useState<number | null>(null)
  const [timeLeft, setTimeLeft] = useState(ROUND1_DURATION_SECONDS)
  const [roundStartTimeMs, setRoundStartTimeMs] = useState<number | null>(null)
  const [round1Locked, setRound1Locked] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [activeRound, setActiveRound] = useState<"round1" | "round2" | "none">("none")
  const [ctrlFEggOpen, setCtrlFEggOpen] = useState(false)
  const [ctrlFTriggered, setCtrlFTriggered] = useState(false)

  // Load user and existing answers
  useEffect(() => {
    const loadData = async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        // Load existing answers
        const { data: existingAnswers } = await supabase
          .from("answers")
          .select("question_id, selected_option, is_correct")
          .eq("team_id", user.id)
        if (existingAnswers && existingAnswers.length > 0) {
          const loaded: Record<number, string> = {}
          const submittedMap: Record<number, boolean> = {}
          const resultMap: Record<number, boolean> = {}
          existingAnswers.forEach((a) => {
            loaded[a.question_id] = a.selected_option
            submittedMap[a.question_id] = true
            resultMap[a.question_id] = Boolean(a.is_correct)
          })
          setAnswers(loaded)
          setSubmittedAnswers(submittedMap)
          setAnswerResults(resultMap)
        }
      }
    }
    loadData()
  }, [])

  useEffect(() => {
    let mounted = true

    const loadRoundState = async () => {
      try {
        const res = await fetch("/api/competition/state", { cache: "no-store" })
        if (!res.ok) return
        const data = await res.json()
        if (mounted) {
          setActiveRound(data.activeRound ?? "none")
          if (data.activeRound === "round2") {
            router.replace("/dashboard/coding")
          }
          if (data.activeRound === "none") {
            router.replace("/dashboard/rules")
          }
        }
      } catch {
        // Ignore transient failures.
      }
    }

    loadRoundState()
    const interval = setInterval(loadRoundState, 5000)
    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [router])

  // Fetch Round 1 start time from DB and compute initial remaining time.
  useEffect(() => {
    let mounted = true

    const syncRound1Timer = async () => {
      try {
        const supabase = createClient()
        const { data, error } = await supabase
          .from("competition_state")
          .select("started_at, is_started")
          .eq("id", 1)
          .single()

        if (!mounted || error || !data?.is_started || !data?.started_at) {
          setRoundStartTimeMs(null)
          setTimeLeft(0)
          setRound1Locked(true)
          return
        }

        const startMs = new Date(data.started_at).getTime()
        const elapsed = Math.floor((Date.now() - startMs) / 1000)
        const remaining = ROUND1_DURATION_SECONDS - elapsed

        setRoundStartTimeMs(startMs)
        if (remaining <= 0) {
          setTimeLeft(0)
          setRound1Locked(true)
          return
        }

        setTimeLeft(remaining)
        setRound1Locked(false)
      } catch {
        // Ignore transient failures. Existing timer state remains.
      }
    }

    syncRound1Timer()
    return () => {
      mounted = false
    }
  }, [])

  // Recompute remaining time from Date.now() and started_at every second.
  useEffect(() => {
    if (!roundStartTimeMs) return

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - roundStartTimeMs) / 1000)
      const remaining = ROUND1_DURATION_SECONDS - elapsed

      if (remaining <= 0) {
        setTimeLeft(0)
        setRound1Locked(true)
        return
      }

      setTimeLeft(remaining)
      setRound1Locked(false)
    }, 1000)

    return () => clearInterval(interval)
  }, [roundStartTimeMs])

  // Ctrl+F easter egg
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "f") {
        e.preventDefault()
        if (activeRound === "round1" && !ctrlFTriggered) {
          setCtrlFTriggered(true)
          setCtrlFEggOpen(true)
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [ctrlFTriggered, activeRound])

  const selectAnswer = (questionId: number, value: string) => {
    if (round1Locked) return
    if (submittedAnswers[questionId]) return
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
  }

  const handleSubmitCurrent = useCallback(async () => {
    if (!userId) return

    const question = questions[currentQuestion]
    const selected = answers[question.id]

    if (submittedAnswers[question.id]) {
      return
    }

    if (round1Locked || timeLeft <= 0) {
      toast.error("Round 1 has ended.")
      return
    }

    if (!selected) {
      toast.error("Please select an option before submitting.")
      return
    }

    if (activeRound !== "round1") {
      toast.error("Round 1 is not active right now.")
      return
    }

    try {
      setSubmittingQuestionId(question.id)
      const response = await fetch("/api/round1/submit-question", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          questionId: question.id,
          selectedOption: selected,
        }),
      })

      const payload = await response.json()

      if (!response.ok) {
        toast.error(payload.error ?? "Failed to submit answer.")
        return
      }

      setAnswers((prev) => ({
        ...prev,
        [question.id]: payload.selectedOption ?? selected,
      }))
      setSubmittedAnswers((prev) => ({ ...prev, [question.id]: true }))
      setAnswerResults((prev) => ({ ...prev, [question.id]: Boolean(payload.isCorrect) }))

      if (payload.alreadyAnswered) {
        toast.message("Already Answered")
      } else if (payload.isCorrect) {
        toast.success("Correct ✅")
      } else {
        toast.error("Wrong ❌")
      }
    } catch {
      toast.error("Failed to submit answer.")
    } finally {
      setSubmittingQuestionId(null)
    }
  }, [answers, currentQuestion, activeRound, submittedAnswers, userId, round1Locked, timeLeft])

  const q = questions[currentQuestion]
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const answeredCount = Object.keys(submittedAnswers).length

  const isTimeWarning = timeLeft < 5 * 60

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
          CODE CHEF &ndash; Round 1
        </h1>
        <p className="mt-2 text-muted-foreground">
          Dive deep and discover hidden treasures.
        </p>
        <p className="mt-1 text-xs text-muted-foreground/60 italic">
          Good programmers know how to quickly find what they are looking for.
        </p>
      </div>

      {/* Timer & Progress */}
      <div className="mb-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div
          className={`flex items-center gap-2 rounded-xl px-5 py-2.5 font-mono text-lg ${
            isTimeWarning
              ? "bg-red-500/10 text-red-400 ring-1 ring-red-500/30"
              : "glass text-foreground"
          }`}
        >
          <Clock className="h-5 w-5" />
          {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          {answeredCount} / {questions.length} answered
        </div>
      </div>

      {round1Locked && (
        <div className="mb-6 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-300">
          Round 1 is locked. Time is up.
        </div>
      )}

      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Question navigation sidebar */}
        <div className="flex-shrink-0 lg:w-64">
          <div className="glass rounded-xl p-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground/70 uppercase tracking-wide">
              Questions
            </h3>
            <div className="grid grid-cols-6 gap-2 lg:grid-cols-5">
              {questions.map((question, index) => {
                const isAnswered = !!submittedAnswers[question.id]
                const isCurrent = index === currentQuestion
                return (
                  <button
                    key={question.id}
                    onClick={() => setCurrentQuestion(index)}
                    disabled={round1Locked}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg text-sm font-medium transition-all ${
                      isCurrent
                        ? "bg-primary text-primary-foreground ring-2 ring-primary/50"
                        : isAnswered
                          ? "bg-primary/15 text-primary"
                          : "bg-secondary/50 text-muted-foreground hover:bg-secondary"
                    } ${round1Locked ? "cursor-not-allowed opacity-60" : ""}`}
                    aria-label={`Question ${question.id}${isAnswered ? " (answered)" : ""}`}
                  >
                    {question.id}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Question card */}
        <div className="flex-1">
          <div className="glass rounded-xl p-6 md:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                {q.id}
              </span>
              <span className="text-sm text-muted-foreground">
                Question {q.id} of {questions.length}
              </span>
            </div>

            <h2 className="mb-4 text-lg font-semibold text-foreground">
              {q.text}
            </h2>

            {q.code && (
              <pre className="mb-6 overflow-x-auto rounded-lg bg-secondary/60 p-4 text-sm font-mono text-foreground leading-relaxed">
                {q.code}
              </pre>
            )}

            <div className="flex flex-col gap-3">
              {q.options.map((option) => {
                const isSelected = answers[q.id] === option.value
                const isQuestionSubmitted = Boolean(submittedAnswers[q.id])
                return (
                  <button
                    key={option.value}
                    onClick={() => selectAnswer(q.id, option.value)}
                    disabled={round1Locked || isQuestionSubmitted || timeLeft <= 0}
                    className={`flex items-center gap-3 rounded-xl border px-5 py-4 text-left transition-all ${
                      isSelected
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-border/40 bg-secondary/20 text-foreground hover:border-primary/30 hover:bg-secondary/40"
                    } ${round1Locked || isQuestionSubmitted || timeLeft <= 0 ? "cursor-not-allowed opacity-60" : ""}`}
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-current text-xs font-bold">
                      {option.label}
                    </span>
                    <span className="text-sm">{option.value}</span>
                    {isSelected && (
                      <CheckCircle2 className="ml-auto h-5 w-5" />
                    )}
                    {!isSelected && <Circle className="ml-auto h-5 w-5 opacity-30" />}
                  </button>
                )
              })}
            </div>

            {submittedAnswers[q.id] && (
              <div className="mt-5 rounded-lg border border-border/40 bg-secondary/20 px-4 py-3 text-sm">
                {answerResults[q.id] ? (
                  <span className="font-semibold text-green-400">Correct ✅</span>
                ) : (
                  <span className="font-semibold text-red-400">Wrong ❌</span>
                )}
              </div>
            )}

            {/* Navigation */}
            <div className="mt-8 flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={() =>
                  setCurrentQuestion(Math.max(0, currentQuestion - 1))
                }
                disabled={currentQuestion === 0 || round1Locked}
                className="text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  onClick={handleSubmitCurrent}
                  disabled={
                    submittingQuestionId === q.id ||
                    submittedAnswers[q.id] ||
                    !answers[q.id] ||
                    round1Locked ||
                    timeLeft <= 0 ||
                    activeRound !== "round1"
                  }
                  className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
                >
                  {submittedAnswers[q.id]
                    ? "Already Answered"
                    : submittingQuestionId === q.id
                      ? "Submitting..."
                      : "Submit"}
                </Button>

                {currentQuestion !== questions.length - 1 && (
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setCurrentQuestion(
                        Math.min(questions.length - 1, currentQuestion + 1)
                      )
                    }
                    disabled={round1Locked}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ctrl+F Easter Egg */}
      {activeRound === "round1" && (
        <EasterEggModal
          open={ctrlFEggOpen}
          onOpenChange={setCtrlFEggOpen}
          title="Hidden Question Found"
          description="You discovered a secret challenge."
          question="8, 16, 32, 64, ?"
          options={[
            { label: "A", value: "96" },
            { label: "B", value: "128" },
            { label: "C", value: "256" },
            { label: "D", value: "512" },
          ]}
          correctAnswer="128"
          eggName="ctrl_f_secret"
        />
      )}
    </div>
  )
}
