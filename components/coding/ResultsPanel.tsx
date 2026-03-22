"use client"

import { AlertCircle, CheckCircle2, XCircle, Clock, BarChart3 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getStatusColor, formatExecutionTime, formatMemory } from "@/lib/coding/scoring"

export interface TestResult {
  testCaseIndex: number
  input: string
  expectedOutput: string
  actualOutput: string
  passed: boolean
  executionTime: number
  error?: string
}

interface ResultsPanelProps {
  results?: TestResult[]
  totalScore?: number
  maxScore?: number
  totalExecutionTime?: number
  error?: string
  isLoading?: boolean
  passedSummary?: string
  showFinalActions?: boolean
  onFinalSubmit?: () => Promise<void>
  onTryAgain?: () => void
  isFinalSubmitting?: boolean
}

export function ResultsPanel({
  results,
  totalScore,
  maxScore,
  totalExecutionTime,
  error,
  isLoading,
  passedSummary,
  showFinalActions,
  onFinalSubmit,
  onTryAgain,
  isFinalSubmitting,
}: ResultsPanelProps) {
  if (isLoading) {
    return (
      <div className="glass rounded-xl p-6 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin mx-auto mb-3 border-2 border-primary border-t-transparent rounded-full" />
          <p className="text-sm text-muted-foreground">Executing code...</p>
        </div>
      </div>
    )
  }

  if (!results || results.length === 0) {
    return (
      <div className="glass rounded-xl p-6 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 mx-auto mb-3 rounded-full bg-secondary/50 flex items-center justify-center">
            <BarChart3 className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">
            Run your code to see test results here
          </p>
        </div>
      </div>
    )
  }

  const passedCount = results.filter((r) => r.passed).length
  const failedCount = results.length - passedCount

  return (
    <div className="glass rounded-xl p-6 h-full overflow-y-auto">
      {/* Summary Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Test Results
          </h3>
          {totalScore !== undefined && maxScore !== undefined && (
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Score</p>
              <p className="text-2xl font-bold text-primary">
                {totalScore} / {maxScore}
              </p>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
            <p className="text-xs text-muted-foreground font-mono">Passed</p>
            <p className="text-xl font-bold text-green-400">{passedCount}</p>
          </div>
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            <p className="text-xs text-muted-foreground font-mono">Failed</p>
            <p className="text-xl font-bold text-red-400">{failedCount}</p>
          </div>
          {totalExecutionTime !== undefined && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
              <p className="text-xs text-muted-foreground font-mono">Time</p>
              <p className="text-xl font-bold text-blue-400">
                {formatExecutionTime(totalExecutionTime)}
              </p>
            </div>
          )}
        </div>

        {passedSummary && (
          <p className="text-sm font-medium text-primary">{passedSummary}</p>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-400 mb-1">Error</p>
              <p className="text-xs text-red-400/80 font-mono whitespace-pre-wrap break-words">
                {error}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Test Cases */}
      <div className="space-y-3">
        {results.map((result) => (
          <div
            key={result.testCaseIndex}
            className="border border-border/30 rounded-lg p-4 bg-secondary/30"
          >
            {/* Test Case Header */}
            <div className="flex items-center gap-3 mb-3">
              {result.passed ? (
                <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0" />
              ) : (
                <XCircle className="h-5 w-5 text-red-400 flex-shrink-0" />
              )}
              <span className="font-semibold text-foreground">
                Test Case {result.testCaseIndex + 1}
              </span>
              {result.executionTime !== undefined && (
                <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatExecutionTime(result.executionTime)}
                </span>
              )}
            </div>

            {/* Error if exists */}
            {result.error && (
              <div className="mb-3 p-3 bg-red-500/10 border border-red-500/20 rounded text-xs">
                <p className="font-semibold text-red-400 mb-1">Error</p>
                <pre className="text-red-400/80 font-mono text-xs overflow-x-auto">
                  {result.error}
                </pre>
              </div>
            )}

            {/* Input/Output Comparison */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="font-mono text-muted-foreground mb-1">Input</p>
                <pre className="bg-secondary/60 p-2 rounded font-mono text-foreground whitespace-pre-wrap break-words max-h-24 overflow-y-auto">
                  {result.input}
                </pre>
              </div>
              <div>
                <p className="font-mono text-muted-foreground mb-1">Expected</p>
                <pre className="bg-secondary/60 p-2 rounded font-mono text-foreground whitespace-pre-wrap break-words max-h-24 overflow-y-auto">
                  {result.expectedOutput}
                </pre>
              </div>
              {!result.passed && (
                <div className="col-span-2">
                  <p className="font-mono text-muted-foreground mb-1">Got</p>
                  <pre className="bg-red-500/10 p-2 rounded font-mono text-red-400 whitespace-pre-wrap break-words max-h-24 overflow-y-auto">
                    {result.actualOutput || "(empty)"}
                  </pre>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {showFinalActions && (
        <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button
            onClick={onFinalSubmit}
            disabled={isFinalSubmitting}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isFinalSubmitting ? "Submitting..." : "Submit Final Answer"}
          </Button>
          <Button
            onClick={onTryAgain}
            variant="outline"
            disabled={isFinalSubmitting}
          >
            Try Again
          </Button>
        </div>
      )}
    </div>
  )
}
