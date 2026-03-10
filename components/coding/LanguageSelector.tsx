"use client"

import { LANGUAGE_CONFIG, ProgrammingLanguage } from "@/lib/coding/language-config"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface LanguageSelectorProps {
  value: ProgrammingLanguage
  onChange: (language: ProgrammingLanguage) => void
}

export function LanguageSelector({ value, onChange }: LanguageSelectorProps) {
  const languages = Object.entries(LANGUAGE_CONFIG)

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium text-muted-foreground">
        Language:
      </label>
      <Select value={value} onValueChange={(v) => onChange(v as ProgrammingLanguage)}>
        <SelectTrigger className="w-40 border-border/50 bg-secondary/30 text-foreground">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-card border-border/50">
          {languages.map(([key, config]) => (
            <SelectItem key={key} value={key}>
              {config.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
