"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { toast } from "sonner"

interface EasterEggOption {
  label: string
  value: string
}

interface EasterEggModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  question: string
  code?: string
  options: EasterEggOption[]
  correctAnswer: string
  eggName: string
  onSuccess?: () => void
}

export function EasterEggModal({
  open,
  onOpenChange,
  title,
  description,
  question,
  code,
  options,
  correctAnswer,
  eggName,
  onSuccess,
}: EasterEggModalProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!selected) return
    setLoading(true)
    const correct = selected === correctAnswer
    setIsCorrect(correct)
    setSubmitted(true)

    if (correct) {
      try {
        const supabase = createClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          // Try to insert (will fail silently on duplicate due to unique constraint)
          const { error } = await supabase.from("easter_eggs").insert({
            team_id: user.id,
            egg_name: eggName,
            points_awarded: 3,
          })
          if (!error) {
            // Update team score
            const { data: team } = await supabase
              .from("teams")
              .select("score")
              .eq("id", user.id)
              .single()
            if (team) {
              await supabase
                .from("teams")
                .update({ score: team.score + 3 })
                .eq("id", user.id)
            }
            toast.success("You earned +3 bonus points!")
            onSuccess?.()
          } else {
            toast.info("You already completed this challenge!")
          }
        }
      } catch {
        // silently fail
      }
    }
    setLoading(false)
  }

  const handleClose = () => {
    setSelected(null)
    setSubmitted(false)
    setIsCorrect(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="glass-strong border-primary/20 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl text-primary">{title}</DialogTitle>
          <DialogDescription className="text-muted-foreground leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          <p className="mb-3 font-medium text-foreground">{question}</p>
          {code && (
            <pre className="mb-4 overflow-x-auto rounded-lg bg-secondary/60 p-3 text-sm font-mono text-foreground">
              {code}
            </pre>
          )}

          <div className="flex flex-col gap-2">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  if (!submitted) setSelected(option.value)
                }}
                disabled={submitted}
                className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition-all ${
                  submitted && option.value === correctAnswer
                    ? "border-green-500/50 bg-green-500/10 text-green-400"
                    : submitted && selected === option.value && !isCorrect
                      ? "border-red-500/50 bg-red-500/10 text-red-400"
                      : selected === option.value
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-border/50 bg-secondary/30 text-foreground hover:border-primary/30 hover:bg-secondary/50"
                }`}
              >
                {option.value}
              </button>
            ))}
          </div>

          {submitted && (
            <div
              className={`mt-4 rounded-lg p-3 text-sm ${
                isCorrect
                  ? "bg-green-500/10 text-green-400"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              {isCorrect
                ? "Correct! +3 treasure points awarded!"
                : "Incorrect. The treasure remains hidden."}
            </div>
          )}

          {!submitted && (
            <Button
              onClick={handleSubmit}
              disabled={!selected || loading}
              className="mt-4 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {loading ? "Submitting..." : "Submit Answer"}
            </Button>
          )}

          {submitted && (
            <Button
              onClick={handleClose}
              className="mt-3 w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              Close
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
