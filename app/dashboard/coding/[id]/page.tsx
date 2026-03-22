"use client"

import { useState, useCallback, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { ProblemPanel } from "@/components/coding/ProblemPanel"
import { EditorPanel } from "@/components/coding/EditorPanel"
import { ResultsPanel, TestResult } from "@/components/coding/ResultsPanel"
import { ProgrammingLanguage } from "@/lib/coding/language-config"
import { toast } from "sonner"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Problem {
  id: string
  title: string
  description: string
  difficulty: string
  constraints?: string | string[]
  input_format?: string
  output_format?: string
  sample_test_cases: Array<{ input: string; output: string }>
  max_score: number
}

interface ExistingSubmission {
  id: string
  score: number
  test_cases_passed: number
  total_test_cases: number
}

export default function ProblemSolverPage() {
  const router = useRouter()
  const params = useParams()
  const problemId = params.id as string

  const [problem, setProblem] = useState<Problem | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [results, setResults] = useState<TestResult[] | undefined>()
  const [totalScore, setTotalScore] = useState<number | undefined>()
  const [maxScore, setMaxScore] = useState<number | undefined>()
  const [totalExecutionTime, setTotalExecutionTime] = useState<number | undefined>()
  const [error, setError] = useState<string | undefined>()
  const [passedSummary, setPassedSummary] = useState<string | undefined>()
  const [pendingFinalSubmission, setPendingFinalSubmission] = useState<{
    code: string
    language: ProgrammingLanguage
  } | null>(null)
  const [isFinalSubmitting, setIsFinalSubmitting] = useState(false)
  const [existingSubmission, setExistingSubmission] = useState<ExistingSubmission | null>(null)

  useEffect(() => {
    let mounted = true

    const syncRoundAccess = async () => {
      try {
        const res = await fetch("/api/competition/state", { cache: "no-store" })
        if (!res.ok) return
        const data = await res.json()
        if (!mounted) return

        if (data.activeRound === "round1") {
          router.replace("/dashboard")
          return
        }

        if (data.activeRound === "none") {
          router.replace("/dashboard/rules")
        }
      } catch {
        // Ignore transient failures.
      }
    }

    syncRoundAccess()
    const interval = setInterval(syncRoundAccess, 5000)
    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [router])

  // Fetch problem details
  useEffect(() => {
    const fetchProblem = async () => {
      try {
        const response = await fetch(`/api/coding/problems/${problemId}`)
        if (response.ok) {
          const data = await response.json()
          setProblem(data)
          setMaxScore(data.max_score)
          setFetchError(null)
        } else {
          const errorData = await response.json()
          const message = errorData.error || "Failed to load problem"
          setFetchError(message)
          toast.error(message)
        }
      } catch (error) {
        console.error("Failed to fetch problem:", error)
        setFetchError("Failed to load problem")
        toast.error("Failed to load problem")
      } finally {
        setLoading(false)
      }
    }

    fetchProblem()
  }, [problemId])

  useEffect(() => {
    const fetchExistingSubmission = async () => {
      try {
        const response = await fetch(
          `/api/coding/submissions?problemId=${encodeURIComponent(problemId)}`,
          { cache: "no-store" }
        )

        if (!response.ok) {
          return
        }

        const data = await response.json()
        if (!Array.isArray(data) || data.length === 0) {
          setExistingSubmission(null)
          return
        }

        const submission = data[0] as ExistingSubmission
        setExistingSubmission(submission)
        setTotalScore(submission.score)
        setPassedSummary(
          `You have already submitted this problem (${submission.test_cases_passed}/${submission.total_test_cases} passed).`
        )
        setError("You have already submitted this problem")
      } catch {
        // Ignore transient failures.
      }
    }

    fetchExistingSubmission()
  }, [problemId])

  const handleRun = useCallback(
    async (code: string, language: ProgrammingLanguage) => {
      setIsRunning(true)
      setError(undefined)
      setResults(undefined)
      setTotalScore(undefined)
      setPassedSummary(undefined)
      setPendingFinalSubmission(null)

      try {
        const response = await fetch("/api/coding/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            problemId,
            code,
            language,
          }),
        })

        if (response.ok) {
          const data = await response.json()
          setResults(data.testResults)
          setTotalExecutionTime(data.totalExecutionTime)

          const passed = data.testResults.filter((r: TestResult) => r.passed).length
          toast.success(`${passed} / ${data.testResults.length} test cases passed`)
        } else {
          const errorData = await response.json()
          setError(errorData.error || "Failed to execute code")
          toast.error("Code execution failed")
        }
      } catch (error) {
        console.error("Run error:", error)
        setError("Failed to execute code")
        toast.error("Failed to execute code")
      } finally {
        setIsRunning(false)
      }
    },
    [problemId]
  )

  const handleSubmit = useCallback(
    async (code: string, language: ProgrammingLanguage) => {
      if (existingSubmission) {
        setError("You have already submitted this problem")
        toast.error("You have already submitted this problem")
        return
      }

      setIsSubmitting(true)
      setError(undefined)
      setResults(undefined)
      setPassedSummary(undefined)
      setPendingFinalSubmission(null)

      try {
        const response = await fetch("/api/coding/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            problemId,
            code,
            language,
          }),
        })

        if (response.ok) {
          const data = await response.json()
          setResults(data.testResults)
          setTotalScore(data.score)
          setTotalExecutionTime(data.totalExecutionTime)
          setPassedSummary(data.passedSummary)
          setPendingFinalSubmission({ code, language })

          const passed = data.testResults.filter((r: TestResult) => r.passed).length
          toast.success(`Evaluation complete: ${passed}/${data.testResults.length} passed`)
        } else {
          const errorData = await response.json()
          setError(errorData.error || "Failed to submit code")
          toast.error("Submission failed")
        }
      } catch (error) {
        console.error("Submit error:", error)
        setError("Failed to submit code")
        toast.error("Failed to submit code")
      } finally {
        setIsSubmitting(false)
      }
    },
    [problemId, existingSubmission]
  )

  const handleFinalSubmit = useCallback(async () => {
    if (existingSubmission) {
      setError("You have already submitted this problem")
      toast.error("You have already submitted this problem")
      return
    }

    if (!pendingFinalSubmission) return

    setIsFinalSubmitting(true)
    setError(undefined)

    try {
      const response = await fetch("/api/coding/final-submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId,
          code: pendingFinalSubmission.code,
          language: pendingFinalSubmission.language,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setResults(data.testResults)
        setTotalScore(data.score)
        setTotalExecutionTime(data.totalExecutionTime)
        setPassedSummary(data.passedSummary)
        setPendingFinalSubmission(null)
        toast.success(`Final submission saved. Score: ${data.score}`)
      } else {
        const errorData = await response.json()
        setError(errorData.error || "Failed to submit final answer")
        toast.error("Final submission failed")
      }
    } catch (submitError) {
      console.error("Final submit error:", submitError)
      setError("Failed to submit final answer")
      toast.error("Failed to submit final answer")
    } finally {
      setIsFinalSubmitting(false)
    }
  }, [pendingFinalSubmission, problemId, existingSubmission])

  const handleTryAgain = useCallback(() => {
    setPendingFinalSubmission(null)
    setResults(undefined)
    setTotalScore(undefined)
    setPassedSummary(undefined)
    setError(undefined)
  }, [])

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (fetchError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="glass rounded-xl p-8 text-center">
          <p className="text-muted-foreground">{fetchError}</p>
        </div>
      </div>
    )
  }

  if (!problem) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="glass rounded-xl p-8 text-center">
          <p className="text-muted-foreground">Problem not found</p>
        </div>
      </div>
    )
  }

  const sampleTestCase = problem.sample_test_cases[0]

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 md:py-8">
      <div className="space-y-6">
        <div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/dashboard/coding")}
            className="px-0 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            ← Back to Questions
          </Button>
        </div>

        {/* Top Section: Problem + Editor */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(280px,25%)_minmax(0,75%)] lg:h-[calc(100vh-360px)] lg:min-h-[540px]">
          {/* Left: Problem */}
          <section className="min-h-0 space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Problem
            </h2>
            <div className="h-full min-h-[360px] lg:min-h-0">
              <ProblemPanel
                title={problem.title}
                description={problem.description}
                difficulty={problem.difficulty}
                constraints={problem.constraints}
                inputFormat={problem.input_format}
                outputFormat={problem.output_format}
                sampleInput={sampleTestCase?.input}
                sampleOutput={sampleTestCase?.output}
              />
            </div>
          </section>

          {/* Right: Code Editor */}
          <section className="min-h-0 space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Code Editor
            </h2>
            <div className="h-full min-h-[420px] lg:min-h-0">
              <EditorPanel
                problemId={problemId}
                onRun={handleRun}
                onSubmit={handleSubmit}
                isRunning={isRunning}
                isSubmitting={isSubmitting}
                submitDisabled={Boolean(existingSubmission)}
                submitDisabledMessage={
                  existingSubmission
                    ? "You have already submitted this problem"
                    : undefined
                }
                readOnly={Boolean(existingSubmission)}
              />
            </div>
          </section>
        </div>

        {/* Bottom Section: Results */}
        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Results
          </h2>
          <ResultsPanel
            results={results}
            totalScore={totalScore}
            maxScore={maxScore}
            totalExecutionTime={totalExecutionTime}
            error={error}
            isLoading={isRunning || isSubmitting}
            passedSummary={passedSummary}
            showFinalActions={Boolean(pendingFinalSubmission)}
            onFinalSubmit={handleFinalSubmit}
            onTryAgain={handleTryAgain}
            isFinalSubmitting={isFinalSubmitting}
          />
        </section>
      </div>
    </div>
  )
}
