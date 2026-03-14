"use client"

import { useState, useCallback, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Plus, Trash2, Eye, EyeOff, Loader2, X } from "lucide-react"

interface CodingProblem {
  id: string
  title: string
  description: string
  difficulty: "easy" | "medium" | "hard"
  is_published: boolean
  max_score: number
}

interface TestCase {
  input: string
  output: string
  isHidden?: boolean
}

export function AdminCodingProblems() {
  const [problems, setProblems] = useState<CodingProblem[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [constraints, setConstraints] = useState("")
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("easy")
  const [maxScore, setMaxScore] = useState("100")
  const [sampleTestCases, setSampleTestCases] = useState<TestCase[]>([
    { input: "", output: "" },
  ])
  const [hiddenTestCases, setHiddenTestCases] = useState<TestCase[]>([
    { input: "", output: "", isHidden: true },
  ])
  const [solutionCode, setSolutionCode] = useState("")

  const fetchProblems = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/coding/problems", {
        headers: { "Content-Type": "application/json" },
      })
      if (response.ok) {
        const data = await response.json()
        setProblems(data)
      }
    } catch (error) {
      console.error("Failed to fetch problems:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProblems()
  }, [fetchProblems])

  const handleCreateProblem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !description || !constraints || !solutionCode) {
      toast.error("Please fill in all required fields")
      return
    }

    if (sampleTestCases.some(tc => !tc.input || !tc.output)) {
      toast.error("All sample test cases must have input and output")
      return
    }

    if (hiddenTestCases.some(tc => !tc.input || !tc.output)) {
      toast.error("All hidden test cases must have input and output")
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch("/api/admin/coding/problems", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          constraints,
          difficulty,
          max_score: parseInt(maxScore),
          sample_test_cases: sampleTestCases,
          hidden_test_cases: hiddenTestCases,
          solution_code: solutionCode,
        }),
      })

      if (response.ok) {
        toast.success("Problem created successfully")
        setTitle("")
        setDescription("")
        setConstraints("")
        setDifficulty("easy")
        setMaxScore("100")
        setSampleTestCases([{ input: "", output: "" }])
        setHiddenTestCases([{ input: "", output: "", isHidden: true }])
        setSolutionCode("")
        setDialogOpen(false)
        await fetchProblems()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to create problem")
      }
    } catch (error) {
      console.error("Error creating problem:", error)
      toast.error("Failed to create problem")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleTogglePublish = async (problem: CodingProblem) => {
    console.log("Toggling publish for problem", problem)

    if (!problem.id) {
      toast.error("Problem ID is missing — please refresh the page.")
      return
    }

    try {
      const url = `/api/admin/coding/problems/${problem.id}`
      const body = JSON.stringify({ is_published: !problem.is_published })

      console.log("Publishing request", { url, body })

      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
      })

      if (response.ok) {
        toast.success(
          problem.is_published
            ? "Problem unpublished"
            : "Problem published"
        )
        await fetchProblems()
      } else {
        const text = await response.text()
        console.log("Raw response text:", text)

        let errorBody: any = {}
        try {
          errorBody = JSON.parse(text)
        } catch {
          errorBody = { error: text }
        }

        console.error(
          "API error:",
          response.status,
          response.statusText,
          errorBody
        )

        toast.error(
          errorBody.error ||
            errorBody.message ||
            `Failed to update problem (status: ${response.status})`
        )
      }
    } catch (error) {
      console.error("Error toggling publish:", error)
      toast.error("Failed to update problem")
    }
  }

  const handleDeleteProblem = async (problemId: string) => {
    if (!problemId) {
      toast.error("Problem ID is missing — please refresh the page.")
      return
    }

    if (!confirm("Are you sure you want to delete this problem?")) return

    try {
      const response = await fetch(`/api/admin/coding/problems/${problemId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Problem deleted")
        await fetchProblems()
      }
    } catch (error) {
      console.error("Error deleting problem:", error)
      toast.error("Failed to delete problem")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500">
            Coding Problems Management - {problems.length} problems
          </h2>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="gap-2 border border-green-500/40 bg-green-500/10 font-mono text-green-400 hover:bg-green-500/20"
        >
          <Plus className="h-4 w-4" />
          Create Problem
        </Button>
      </div>

      {/* Create Problem Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-gray-900 border-gray-800">
          <DialogHeader>
            <DialogTitle className="text-gray-100">Create New Problem</DialogTitle>
            <DialogDescription className="text-gray-400">
              Add a new coding problem to the Round 2 competition
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateProblem} className="space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="grid gap-2">
              <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                Title *
              </Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Problem title"
                className="border-gray-700 bg-gray-800 text-gray-200 placeholder:text-gray-600"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                Description *
              </Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Problem description and statement..."
                rows={4}
                className="resize-none border-gray-700 bg-gray-800 text-gray-200 placeholder:text-gray-600 font-mono text-sm"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                Constraints *
              </Label>
              <Textarea
                value={constraints}
                onChange={(e) => setConstraints(e.target.value)}
                placeholder="Example:&#10;1 <= n <= 1000&#10;1 <= arr[i] <= 10^9&#10;Time limit: 2 seconds"
                rows={3}
                className="resize-none border-gray-700 bg-gray-800 text-gray-200 placeholder:text-gray-600 font-mono text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                  Difficulty
                </Label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="rounded-md border border-gray-700 bg-gray-800 px-3 py-2 font-mono text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500/50"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div className="grid gap-2">
                <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                  Max Score
                </Label>
                <Input
                  type="number"
                  value={maxScore}
                  onChange={(e) => setMaxScore(e.target.value)}
                  className="border-gray-700 bg-gray-800 text-gray-200"
                  min="1"
                  required
                />
              </div>
            </div>

            {/* Sample Test Cases */}
            <div className="grid gap-2 border-t border-gray-700 pt-4">
              <div className="flex items-center justify-between">
                <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                  Sample Test Cases (Visible to Users) *
                </Label>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setSampleTestCases([...sampleTestCases, { input: "", output: "" }])}
                  className="gap-1 bg-green-500/10 border border-green-500/40 text-green-400 hover:bg-green-500/20"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </Button>
              </div>
              <div className="space-y-3">
                {sampleTestCases.map((testCase, idx) => (
                  <div key={idx} className="grid gap-2 border border-gray-700 p-3 rounded bg-gray-800/50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-gray-400">Test Case {idx + 1}</span>
                      {sampleTestCases.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSampleTestCases(sampleTestCases.filter((_, i) => i !== idx))}
                          className="text-red-400 hover:text-red-300"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-xs text-gray-400">Input</Label>
                      <Textarea
                        value={testCase.input}
                        onChange={(e) => {
                          const updated = [...sampleTestCases]
                          updated[idx].input = e.target.value
                          setSampleTestCases(updated)
                        }}
                        placeholder="Input (one line or multiple lines)"
                        rows={2}
                        className="resize-none border-gray-600 bg-gray-900 text-gray-200 placeholder:text-gray-600 font-mono text-xs"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-xs text-gray-400">Expected Output</Label>
                      <Textarea
                        value={testCase.output}
                        onChange={(e) => {
                          const updated = [...sampleTestCases]
                          updated[idx].output = e.target.value
                          setSampleTestCases(updated)
                        }}
                        placeholder="Expected output"
                        rows={2}
                        className="resize-none border-gray-600 bg-gray-900 text-gray-200 placeholder:text-gray-600 font-mono text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hidden Test Cases */}
            <div className="grid gap-2 border-t border-gray-700 pt-4">
              <div className="flex items-center justify-between">
                <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                  Hidden Test Cases (For Evaluation) *
                </Label>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setHiddenTestCases([...hiddenTestCases, { input: "", output: "", isHidden: true }])}
                  className="gap-1 bg-blue-500/10 border border-blue-500/40 text-blue-400 hover:bg-blue-500/20"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </Button>
              </div>
              <div className="space-y-3">
                {hiddenTestCases.map((testCase, idx) => (
                  <div key={idx} className="grid gap-2 border border-gray-700 p-3 rounded bg-gray-800/50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-gray-400">Hidden Test {idx + 1}</span>
                      {hiddenTestCases.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setHiddenTestCases(hiddenTestCases.filter((_, i) => i !== idx))}
                          className="text-red-400 hover:text-red-300"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-xs text-gray-400">Input</Label>
                      <Textarea
                        value={testCase.input}
                        onChange={(e) => {
                          const updated = [...hiddenTestCases]
                          updated[idx].input = e.target.value
                          setHiddenTestCases(updated)
                        }}
                        placeholder="Input (one line or multiple lines)"
                        rows={2}
                        className="resize-none border-gray-600 bg-gray-900 text-gray-200 placeholder:text-gray-600 font-mono text-xs"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-xs text-gray-400">Expected Output</Label>
                      <Textarea
                        value={testCase.output}
                        onChange={(e) => {
                          const updated = [...hiddenTestCases]
                          updated[idx].output = e.target.value
                          setHiddenTestCases(updated)
                        }}
                        placeholder="Expected output"
                        rows={2}
                        className="resize-none border-gray-600 bg-gray-900 text-gray-200 placeholder:text-gray-600 font-mono text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Solution Code */}
            <div className="grid gap-2 border-t border-gray-700 pt-4">
              <Label className="font-mono text-xs uppercase tracking-widest text-gray-500">
                Solution Code (Reference) *
              </Label>
              <Textarea
                value={solutionCode}
                onChange={(e) => setSolutionCode(e.target.value)}
                placeholder="Provide a reference solution..."
                rows={8}
                className="resize-none border-gray-700 bg-gray-800 text-gray-200 placeholder:text-gray-600 font-mono text-sm"
                required
              />
            </div>

            <div className="flex gap-2 pt-4 border-t border-gray-700">
              <Button
                type="button"
                onClick={() => {
                  setDialogOpen(false)
                  setTitle("")
                  setDescription("")
                  setConstraints("")
                  setDifficulty("easy")
                  setMaxScore("100")
                  setSampleTestCases([{ input: "", output: "" }])
                  setHiddenTestCases([{ input: "", output: "", isHidden: true }])
                  setSolutionCode("")
                }}
                variant="outline"
                className="flex-1 border-gray-700 text-gray-400 hover:text-gray-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 gap-2 border border-green-500/40 bg-green-500/10 font-mono text-green-400 hover:bg-green-500/20 disabled:opacity-40"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Create Problem
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Problems List */}
      <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-green-400" />
          </div>
        ) : problems.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-gray-600">
            <p className="font-mono text-sm">No problems created yet</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3 w-24 text-center">Difficulty</th>
                <th className="px-4 py-3 w-20 text-center">Score</th>
                <th className="px-4 py-3 w-20 text-center">Status</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((problem) => (
                <tr
                  key={problem.id}
                  className="border-b border-gray-800/50 transition-colors hover:bg-gray-800/30"
                >
                  <td className="px-4 py-3 text-gray-100">{problem.title}</td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`font-mono text-xs font-semibold px-2 py-1 rounded ${
                        problem.difficulty === "easy"
                          ? "text-green-400"
                          : problem.difficulty === "medium"
                          ? "text-yellow-400"
                          : "text-red-400"
                      }`}
                    >
                      {problem.difficulty.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-400">
                    {problem.max_score}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`font-mono text-xs font-semibold ${
                        problem.is_published ? "text-green-400" : "text-gray-500"
                      }`}
                    >
                      {problem.is_published ? "PUBLISHED" : "DRAFT"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleTogglePublish(problem)}
                        title={
                          problem.is_published
                            ? "Unpublish"
                            : "Publish"
                        }
                        className="flex h-7 w-7 items-center justify-center rounded border border-blue-500/30 bg-blue-950/30 text-blue-400 hover:bg-blue-500/20"
                      >
                        {problem.is_published ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        onClick={() => handleDeleteProblem(problem.id)}
                        title="Delete"
                        className="flex h-7 w-7 items-center justify-center rounded border border-red-500/30 bg-red-950/30 text-red-400 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
