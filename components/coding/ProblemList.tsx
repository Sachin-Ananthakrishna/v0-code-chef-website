"use client"

import { useMemo, useState, useEffect } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getDifficultyBadgeClass } from "@/lib/coding/scoring"
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react"

interface Problem {
  id: string
  title: string
  difficulty: string
  description: string
  max_score: number
  created_at?: string
}

interface SubmissionRecord {
  problem_id: string
  score: number
  test_cases_passed: number
  total_test_cases: number
}

interface SolvedStatus {
  score: number
  testCasesPassed: number
  totalTestCases: number
}

type DifficultyFilter = "all" | "easy" | "medium" | "hard"

const DIFFICULTY_ORDER: Record<string, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
}

const FILTER_OPTIONS: Array<{ value: DifficultyFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
]

export function ProblemList() {
  const [problems, setProblems] = useState<Problem[]>([])
  const [solvedByProblemId, setSolvedByProblemId] = useState<Record<string, SolvedStatus>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<DifficultyFilter>("all")

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        const [problemsResponse, submissionsResponse] = await Promise.all([
          fetch("/api/coding/problems"),
          fetch("/api/coding/submissions"),
        ])

        if (problemsResponse.ok && submissionsResponse.ok) {
          const [problemsData, submissionsData] = await Promise.all([
            problemsResponse.json(),
            submissionsResponse.json(),
          ])

          setProblems(Array.isArray(problemsData) ? problemsData : [])

          const solvedMap: Record<string, SolvedStatus> = {}
          const submissions = Array.isArray(submissionsData)
            ? (submissionsData as SubmissionRecord[])
            : []

          for (const submission of submissions) {
            if (!submission?.problem_id) continue
            const current = solvedMap[submission.problem_id]
            if (!current || submission.score > current.score) {
              solvedMap[submission.problem_id] = {
                score: submission.score ?? 0,
                testCasesPassed: submission.test_cases_passed ?? 0,
                totalTestCases: submission.total_test_cases ?? 0,
              }
            }
          }

          setSolvedByProblemId(solvedMap)
          setError(null)
        } else {
          const errorPayload = await problemsResponse
            .json()
            .catch(() => ({ error: "Failed to load Round 2 data" }))
          setError(errorPayload.error || "Failed to load Round 2 data")
          console.error("API error:", errorPayload)
        }
      } catch (error) {
        console.error("Failed to fetch Round 2 data:", error)
        setError("Failed to fetch Round 2 data")
      } finally {
        setLoading(false)
      }
    }

    fetchProblems()
  }, [])

  const sortedProblems = useMemo(() => {
    return [...problems].sort((a, b) => {
      const difficultyA = (a.difficulty || "").toLowerCase()
      const difficultyB = (b.difficulty || "").toLowerCase()

      const difficultyRankA = DIFFICULTY_ORDER[difficultyA] ?? 99
      const difficultyRankB = DIFFICULTY_ORDER[difficultyB] ?? 99

      if (difficultyRankA !== difficultyRankB) {
        return difficultyRankA - difficultyRankB
      }

      const createdAtA = a.created_at ? new Date(a.created_at).getTime() : 0
      const createdAtB = b.created_at ? new Date(b.created_at).getTime() : 0

      if (createdAtA !== createdAtB) {
        return createdAtA - createdAtB
      }

      return a.id.localeCompare(b.id)
    })
  }, [problems])

  const filteredProblems = useMemo(() => {
    if (activeFilter === "all") return sortedProblems
    return sortedProblems.filter(
      (problem) => (problem.difficulty || "").toLowerCase() === activeFilter
    )
  }, [activeFilter, sortedProblems])

  const groupedProblems = useMemo(() => {
    const groups: Record<"easy" | "medium" | "hard", Problem[]> = {
      easy: [],
      medium: [],
      hard: [],
    }

    for (const problem of filteredProblems) {
      const key = (problem.difficulty || "").toLowerCase() as "easy" | "medium" | "hard"
      if (key === "easy" || key === "medium" || key === "hard") {
        groups[key].push(problem)
      }
    }

    return groups
  }, [filteredProblems])

  const renderProblemCard = (problem: Problem) => {
    const solvedStatus = solvedByProblemId[problem.id]
    const isSolved = Boolean(solvedStatus)

    const content = (
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
              {problem.title}
            </h3>
            <Badge className={getDifficultyBadgeClass(problem.difficulty)}>
              {problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}
            </Badge>
            {isSolved && (
              <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                Solved
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground line-clamp-1">
            {problem.description}
          </p>
          {isSolved && solvedStatus && (
            <p className="mt-2 text-xs text-emerald-300/90">
              Score: {solvedStatus.score} | Passed: {solvedStatus.testCasesPassed}/{solvedStatus.totalTestCases}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Max Score</p>
            <p className="text-lg font-bold text-primary">{problem.max_score}</p>
          </div>
          {!isSolved && (
            <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
          )}
        </div>
      </div>
    )

    if (isSolved) {
      return (
        <div
          key={problem.id}
          className="glass rounded-xl p-4 border border-emerald-500/30 bg-emerald-500/5 opacity-85 cursor-not-allowed"
          aria-disabled="true"
        >
          {content}
        </div>
      )
    }

    return (
      <Link
        key={problem.id}
        href={`/dashboard/coding/${problem.id}`}
        className="glass rounded-xl p-4 transition-all hover:border-primary/50 hover:bg-secondary/20 block group"
      >
        {content}
      </Link>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass rounded-xl p-8 text-center">
        <p className="text-muted-foreground">{error}</p>
      </div>
    )
  }

  if (problems.length === 0) {
    return (
      <div className="glass rounded-xl p-8 text-center">
        <p className="text-muted-foreground">No problems available yet.</p>
      </div>
    )
  }

  const noFilteredResults = filteredProblems.length === 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {FILTER_OPTIONS.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={activeFilter === option.value ? "default" : "outline"}
            onClick={() => setActiveFilter(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>

      {noFilteredResults ? (
        <div className="glass rounded-xl p-8 text-center">
          <p className="text-muted-foreground">No problems found for this filter.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedProblems.easy.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-green-400">Easy Problems</h2>
              {groupedProblems.easy.map(renderProblemCard)}
            </section>
          )}

          {groupedProblems.medium.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-yellow-400">Medium Problems</h2>
              {groupedProblems.medium.map(renderProblemCard)}
            </section>
          )}

          {groupedProblems.hard.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-red-400">Hard Problems</h2>
              {groupedProblems.hard.map(renderProblemCard)}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
