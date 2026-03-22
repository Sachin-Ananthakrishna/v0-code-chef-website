"use client"

import { useState, useCallback } from "react"
import Editor from "@monaco-editor/react"
import { LANGUAGE_CONFIG, ProgrammingLanguage } from "@/lib/coding/language-config"
import { LanguageSelector } from "./LanguageSelector"
import { Button } from "@/components/ui/button"
import { Loader2, Play, Send } from "lucide-react"

interface EditorPanelProps {
  problemId: string
  onRun: (code: string, language: ProgrammingLanguage) => Promise<void>
  onSubmit: (code: string, language: ProgrammingLanguage) => Promise<void>
  isRunning: boolean
  isSubmitting: boolean
  submitDisabled?: boolean
  submitDisabledMessage?: string
  readOnly?: boolean
}

export function EditorPanel({
  problemId,
  onRun,
  onSubmit,
  isRunning,
  isSubmitting,
  submitDisabled = false,
  submitDisabledMessage,
  readOnly = false,
}: EditorPanelProps) {
  const [code, setCode] = useState(LANGUAGE_CONFIG.python.template)
  const [language, setLanguage] = useState<ProgrammingLanguage>("python")

  const handleLanguageChange = useCallback((newLanguage: ProgrammingLanguage) => {
    setLanguage(newLanguage)
    setCode(LANGUAGE_CONFIG[newLanguage].template)
  }, [])

  const handleRun = useCallback(async () => {
    await onRun(code, language)
  }, [code, language, onRun])

  const handleSubmit = useCallback(async () => {
    await onSubmit(code, language)
  }, [code, language, onSubmit])

  return (
    <div className="glass rounded-xl p-4 md:p-6 h-full flex flex-col">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <LanguageSelector value={language} onChange={handleLanguageChange} />
        <div className="flex gap-2">
          <Button
            onClick={handleRun}
            disabled={isRunning || isSubmitting || readOnly}
            variant="outline"
            className="gap-2 border-primary/50 text-primary hover:bg-primary/10"
            size="sm"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Run Code
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isRunning || isSubmitting || submitDisabled || readOnly}
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            size="sm"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Submit Code
          </Button>
        </div>
      </div>

      {(submitDisabledMessage || readOnly) && (
        <div className="mb-4 rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-300">
          {submitDisabledMessage || "This problem is locked."}
        </div>
      )}

      {/* Editor */}
      <div className="flex-1 border border-border/30 rounded-lg overflow-hidden bg-secondary/40">
        <Editor
          height="100%"
          defaultLanguage={LANGUAGE_CONFIG[language].syntax}
          language={LANGUAGE_CONFIG[language].syntax}
          value={code}
          onChange={(value) => setCode(value || "")}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "Geist Mono, monospace",
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: "on",
            contextmenu: false,
            readOnly,
          }}
        />
      </div>
    </div>
  )
}
