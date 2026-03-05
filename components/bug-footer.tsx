"use client"

import { useState } from "react"
import { Bug } from "lucide-react"
import { EasterEggModal } from "@/components/easter-egg-modal"

export function BugFooter() {
  const [bugEggOpen, setBugEggOpen] = useState(false)

  return (
    <>
      <footer className="relative z-10 mt-16 border-t border-border/20 py-6 text-center">
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/40">
          <span>{"Poseidon's Treasure"} &copy; {new Date().getFullYear()}</span>
          <button
            onClick={() => setBugEggOpen(true)}
            className="ml-2 opacity-30 transition-opacity hover:opacity-100 hover:text-red-400"
            aria-label="Report a bug"
          >
            <Bug className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>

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
    </>
  )
}
