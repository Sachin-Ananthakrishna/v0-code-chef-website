"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { ProblemList } from "@/components/coding/ProblemList"

export default function CodingPage() {
  const router = useRouter()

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
