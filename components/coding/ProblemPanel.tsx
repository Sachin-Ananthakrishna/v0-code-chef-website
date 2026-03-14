"use client"

import { Badge } from "@/components/ui/badge"
import { getDifficultyBadgeClass } from "@/lib/coding/scoring"
import { AlertCircle } from "lucide-react"

interface ProblemPanelProps {
  title: string
  description: string
  difficulty: string
  constraints?: string | string[]
  inputFormat?: string
  outputFormat?: string
  sampleInput?: string
  sampleOutput?: string
}

export function ProblemPanel({
  title,
  description,
  difficulty,
  constraints,
  inputFormat,
  outputFormat,
  sampleInput,
  sampleOutput,
}: ProblemPanelProps) {
  return (
    <div className="glass rounded-xl p-6 md:p-8 h-full overflow-y-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="text-2xl font-bold text-foreground">{title}</h2>
          <Badge className={getDifficultyBadgeClass(difficulty)}>
            {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
          </Badge>
        </div>
      </div>

      {/* Description */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          Description
        </h3>
        <p className="text-foreground whitespace-pre-wrap text-sm leading-relaxed">
          {description}
        </p>
      </div>

      {/* Constraints */}
      {constraints && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Constraints
          </h3>
          {typeof constraints === 'string' ? (
            <p className="text-sm text-foreground whitespace-pre-wrap">
              {constraints}
            </p>
          ) : (
            <ul className="space-y-1 text-sm text-foreground">
              {constraints.map((constraint, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>{constraint}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Input/Output Format */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {inputFormat && (
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Input Format
            </h3>
            <p className="text-sm text-foreground whitespace-pre-wrap">
              {inputFormat}
            </p>
          </div>
        )}
        {outputFormat && (
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Output Format
            </h3>
            <p className="text-sm text-foreground whitespace-pre-wrap">
              {outputFormat}
            </p>
          </div>
        )}
      </div>

      {/* Sample Test Case */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Sample Test Case
        </h3>
        <div className="space-y-3">
          {sampleInput && (
            <div className="bg-secondary/60 rounded-lg p-3">
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">
                Input
              </p>
              <pre className="text-sm font-mono text-foreground whitespace-pre-wrap break-words">
                {sampleInput}
              </pre>
            </div>
          )}
          {sampleOutput && (
            <div className="bg-secondary/60 rounded-lg p-3">
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">
                Output
              </p>
              <pre className="text-sm font-mono text-foreground whitespace-pre-wrap break-words">
                {sampleOutput}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Tip */}
      <div className="mt-8 p-4 bg-primary/10 border border-primary/30 rounded-lg flex gap-3">
        <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-semibold text-primary mb-1 uppercase tracking-wider">
            Tip
          </p>
          <p className="text-sm text-primary/80">
            Click "Run" to test your code against the sample. Click "Submit" to evaluate against all test cases.
          </p>
        </div>
      </div>
    </div>
  )
}
