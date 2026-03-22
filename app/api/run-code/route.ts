import { NextRequest, NextResponse } from "next/server"
import {
  runCodeWithOnlineCompiler,
} from "@/lib/online-compiler"
import {
  isValidLanguage,
  ProgrammingLanguage,
} from "@/lib/coding/language-config"

const MAX_CODE_LENGTH = 120_000

export async function POST(req: NextRequest) {
  try {
    const { sourceCode, language, input } = (await req.json()) as {
      sourceCode?: string
      language?: string
      input?: string
    }

    if (!sourceCode || !language) {
      return NextResponse.json(
        { error: "sourceCode and language are required" },
        { status: 400 }
      )
    }

    if (!isValidLanguage(language)) {
      return NextResponse.json(
        { error: "Unsupported language. Use python, java, c, or cpp." },
        { status: 400 }
      )
    }

    if (sourceCode.length > MAX_CODE_LENGTH) {
      return NextResponse.json(
        { error: `Code too long (max ${MAX_CODE_LENGTH} characters)` },
        { status: 400 }
      )
    }

    const execution = await runCodeWithOnlineCompiler(
      sourceCode,
      language as ProgrammingLanguage,
      typeof input === "string" ? input : ""
    )

    return NextResponse.json({
      output: execution.output,
      status: execution.status,
      executionTime: execution.executionTime,
      errors: {
        compileError: execution.compileError || null,
        runtimeError: execution.runtimeError || null,
        message: execution.error || null,
      },
    })
  } catch (error) {
    console.error("/api/run-code error:", error)
    return NextResponse.json(
      { error: "Failed to run code" },
      { status: 500 }
    )
  }
}
