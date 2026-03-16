"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Bug } from "lucide-react"
import { EasterEggModal } from "@/components/easter-egg-modal"

export function BugFooter() {
  const pathname = usePathname()
  const [bugEggOpen, setBugEggOpen] = useState(false)
  const [activeRound, setActiveRound] = useState<"round1" | "round2" | "none">("none")

  useEffect(() => {
    let mounted = true

    const loadRoundState = async () => {
      try {
        const res = await fetch("/api/competition/state", { cache: "no-store" })
        if (!res.ok) return
        const data = await res.json()
        if (mounted) {
          setActiveRound(data.activeRound ?? "none")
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
  }, [])

  // Hide footer on intro and rules pages — those pages are full-screen standalone flows
  if (pathname === "/dashboard/intro" || pathname === "/dashboard/rules") return null

  return (
    <>
      <footer className="relative z-10 mt-16 border-t border-border/20 py-6 text-center">
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/40">
          <span>CODE CHEF &copy; {new Date().getFullYear()}</span>
          <button
            onClick={() => {
              if (activeRound === "round1") {
                setBugEggOpen(true)
              }
            }}
            className="ml-2 opacity-30 transition-opacity hover:opacity-100 hover:text-red-400"
            aria-label="Report a bug"
          >
            <Bug className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>

      {activeRound === "round1" && (
        <EasterEggModal
          open={bugEggOpen}
          onOpenChange={setBugEggOpen}
          title="Bug Detected"
          description="A bug has been discovered in the system. Solve the secret challenge to eliminate it."
          question="5, 10, 30, 120, ?"
          options={[
            { label: "A", value: "240" },
            { label: "B", value: "360" },
            { label: "C", value: "600" },
            { label: "D", value: "720" },
          ]}
          correctAnswer="600"
          eggName="bug_icon"
        />
      )}
    </>
  )
}
