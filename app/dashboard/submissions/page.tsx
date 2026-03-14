"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { Loader2, Filter, ChevronDown } from "lucide-react"

interface Submission {
  id: string
  problem_id: string
  programming_language: string
  status: string
  test_cases_passed: number
  total_test_cases: number
  execution_time_ms: number
  memory_used_mb: number
  score: number
  submission_timestamp: string
  coding_problems?: {
    id: string
    title: string
    difficulty: string
    max_score: number
  }
}

type StatusType = "pending" | "running" | "success" | "partial" | "compilation_error" | "runtime_error" | "timeout" | "wrong_answer"

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null)

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        const response = await fetch("/api/coding/submissions")
        if (response.ok) {
          const data = await response.json()
          setSubmissions(data)
        } else {
          toast.error("Failed to load submissions")
        }
      } catch (error) {
        console.error("Failed to fetch submissions:", error)
        toast.error("Failed to load submissions")
      } finally {
        setLoading(false)
      }
    }

    fetchSubmissions()
  }, [])

  const getStatusColor = (status: StatusType) => {
    switch (status) {
      case "success":
        return "bg-green-500/10 text-green-400 border-green-500/40"
      case "partial":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/40"
      case "compilation_error":
      case "runtime_error":
      case "wrong_answer":
        return "bg-red-500/10 text-red-400 border-red-500/40"
      case "timeout":
        return "bg-orange-500/10 text-orange-400 border-orange-500/40"
      case "pending":
      case "running":
        return "bg-blue-500/10 text-blue-400 border-blue-500/40"
      default:
        return "bg-gray-500/10 text-gray-400 border-gray-500/40"
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "bg-green-500/10 text-green-400"
      case "medium":
        return "bg-yellow-500/10 text-yellow-400"
      case "hard":
        return "bg-red-500/10 text-red-400"
      default:
        return "bg-gray-500/10 text-gray-400"
    }
  }

  const filteredSubmissions = selectedLanguage
    ? submissions.filter((s) => s.programming_language === selectedLanguage)
    : submissions

  const languages = Array.from(
    new Set(submissions.map((s) => s.programming_language))
  ).sort()

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-green-400" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Submission History
        </h1>
        <p className="mt-2 text-muted-foreground">
          View all your coding submissions and their results.
        </p>
      </div>

      {/* Filters */}
      {languages.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <Button
            variant={selectedLanguage === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedLanguage(null)}
            className="gap-1"
          >
            <Filter className="h-3 w-3" />
            All Languages ({submissions.length})
          </Button>
          {languages.map((lang) => {
            const count = submissions.filter(
              (s) => s.programming_language === lang
            ).length
            return (
              <Button
                key={lang}
                variant={selectedLanguage === lang ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedLanguage(lang)}
              >
                {lang.charAt(0).toUpperCase() + lang.slice(1)} ({count})
              </Button>
            )
          })}
        </div>
      )}

      {/* Submissions Table */}
      {filteredSubmissions.length === 0 ? (
        <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-8 text-center">
          <p className="text-muted-foreground">
            {selectedLanguage
              ? "No submissions found for this language."
              : "No submissions yet. Start solving problems!"}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-800 bg-gray-900">
          <Table>
            <TableHeader className="border-b border-gray-800">
              <TableRow>
                <TableHead className="w-[30%]">Problem</TableHead>
                <TableHead className="w-[15%]">Language</TableHead>
                <TableHead className="w-[20%]">Status</TableHead>
                <TableHead className="w-[15%]">Score</TableHead>
                <TableHead className="w-[20%]">Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSubmissions.map((submission) => (
                <TableRow
                  key={submission.id}
                  className="border-b border-gray-800 hover:bg-gray-800/50 cursor-pointer transition-colors"
                  onClick={() =>
                    setExpandedId(
                      expandedId === submission.id ? null : submission.id
                    )
                  }
                >
                  <TableCell className="font-mono text-sm">
                    <div className="flex flex-col gap-1">
                      <span className="font-medium text-foreground">
                        {submission.coding_problems?.title || "Unknown Problem"}
                      </span>
                      <Badge
                        variant="outline"
                        className={getDifficultyColor(
                          submission.coding_problems?.difficulty || ""
                        )}
                      >
                        {submission.coding_problems?.difficulty || "Unknown"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {submission.programming_language}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={getStatusColor(submission.status as StatusType)}
                    >
                      {submission.status.replace(/_/g, " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono font-bold text-green-400">
                    {submission.score}/{submission.coding_problems?.max_score || 0}
                    <span className="ml-2 text-xs text-gray-400">
                      ({submission.test_cases_passed}/{submission.total_test_cases})
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(submission.submission_timestamp), {
                      addSuffix: true,
                    })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Expanded view - could show code and test results here */}
      {expandedId && (
        <div className="mt-6 rounded-lg border border-gray-700 bg-gray-800/50 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">
              Submission Details ({expandedId.slice(0, 8)}...)
            </h3>
            <button
              onClick={() => setExpandedId(null)}
              className="text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>
          <p className="text-sm text-muted-foreground">
            Detailed code view and test results would be displayed here.
          </p>
        </div>
      )}
    </div>
  )
}
