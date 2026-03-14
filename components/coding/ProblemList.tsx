"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { getDifficultyBadgeClass } from "@/lib/coding/scoring"
import { ArrowRight, Loader2 } from "lucide-react"

interface Problem {
  id: string
  title: string
  difficulty: string
  description: string
  max_score: number
}

export function ProblemList() {
  const [problems, setProblems] = useState<Problem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        const response = await fetch("/api/coding/problems")
        if (response.ok) {
          const data = await response.json()
          setProblems(data)
          setError(null)
        } else {
          const errorData = await response.json()
          setError(errorData.error || "Failed to load problems")
          console.error("API error:", errorData)
        }
      } catch (error) {
        console.error("Failed to fetch problems:", error)
        setError("Failed to fetch problems")
      } finally {
        setLoading(false)
      }
    }

    fetchProblems()
  }, [])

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

  return (
    <div className="space-y-3">
      {problems.map((problem) => (
        <Link
          key={problem.id}
          href={`/dashboard/coding/${problem.id}`}
          className="glass rounded-xl p-4 transition-all hover:border-primary/50 hover:bg-secondary/20 block group"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                  {problem.title}
                </h3>
                <Badge className={getDifficultyBadgeClass(problem.difficulty)}>
                  {problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-1">
                {problem.description}
              </p>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Max Score</p>
                <p className="text-lg font-bold text-primary">{problem.max_score}</p>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}
