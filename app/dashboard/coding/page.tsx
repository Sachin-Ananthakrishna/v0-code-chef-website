"use client"

import { ProblemList } from "@/components/coding/ProblemList"

export default function CodingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
          CODE CHEF &ndash; Round 2
        </h1>
        <p className="mt-2 text-muted-foreground">
          Solve coding challenges and climb the leaderboard.
        </p>
        <p className="mt-1 text-xs text-muted-foreground/60 italic">
          Code execution with secure sandboxing and multi-language support.
        </p>
      </div>

      {/* Problems List */}
      <ProblemList />
    </div>
  )
}
