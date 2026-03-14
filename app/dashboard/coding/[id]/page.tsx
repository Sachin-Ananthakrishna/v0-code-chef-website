"use client"

import { useState, useCallback, useEffect } from "react"
import { useParams } from "next/navigation"
import { ProblemPanel } from "@/components/coding/ProblemPanel"
import { EditorPanel } from "@/components/coding/EditorPanel"
import { ResultsPanel, TestResult } from "@/components/coding/ResultsPanel"
import { ProgrammingLanguage } from "@/lib/coding/language-config"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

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

export default function ProblemSolverPage() {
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

  const handleRun = useCallback(
    async (code: string, language: ProgrammingLanguage) => {
      setIsRunning(true)
      setError(undefined)
      setResults(undefined)
      setTotalScore(undefined)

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
      setIsSubmitting(true)
      setError(undefined)
      setResults(undefined)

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

          const passed = data.testResults.filter((r: TestResult) => r.passed).length
          toast.success(`Submitted! Score: ${data.score}/${data.maxScore}`)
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
    [problemId]
  )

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
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Three-panel layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-200px)] min-h-[600px]">
        {/* Left Panel - Problem Description */}
        <div className="lg:col-span-1 overflow-hidden">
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

        {/* Center - Code Editor */}
        <div className="lg:col-span-1 overflow-hidden">
          <EditorPanel
            problemId={problemId}
            onRun={handleRun}
            onSubmit={handleSubmit}
            isRunning={isRunning}
            isSubmitting={isSubmitting}
          />
        </div>

        {/* Right Panel - Results */}
        <div className="lg:col-span-1 overflow-hidden">
          <ResultsPanel
            results={results}
            totalScore={totalScore}
            maxScore={maxScore}
            totalExecutionTime={totalExecutionTime}
            error={error}
            isLoading={isRunning || isSubmitting}
          />
        </div>
      </div>
    </div>
  )
}
