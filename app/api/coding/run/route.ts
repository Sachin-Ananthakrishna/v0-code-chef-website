import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { executeCodeAgainstTestCases } from "@/lib/online-compiler"
import { isValidLanguage, ProgrammingLanguage } from "@/lib/coding/language-config"
import { ensureTeamCanAccessRound2 } from "@/lib/coding/round2"

const MAX_CODE_LENGTH = 120_000
const REQUIRED_PUBLIC_TEST_CASES = 3
const MAX_INPUT_LENGTH = 10_000
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(req: NextRequest) {
  try {
    const { problemId, code, language } = (await req.json()) as {
      problemId?: string
      code?: string
      language?: string
    }

    if (!problemId || !code || !language) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    if (!UUID_REGEX.test(problemId)) {
      return NextResponse.json(
        { error: "Invalid problem ID format" },
        { status: 400 }
      )
    }

    if (!isValidLanguage(language)) {
      return NextResponse.json({ error: "Unsupported language" }, { status: 400 })
    }

    if (code.length > MAX_CODE_LENGTH) {
      return NextResponse.json(
        { error: `Code too long (max ${MAX_CODE_LENGTH} characters)` },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const access = await ensureTeamCanAccessRound2(supabase, user.id)
    if (!access.allowed) {
      return NextResponse.json(
        { error: access.reason ?? "Forbidden" },
        { status: 403 }
      )
    }

    // Get problem with sample test cases only
    const { data: problem, error: problemError } = await supabase
      .from("coding_problems")
      .select("id, is_published, sample_test_cases, time_limit_ms")
      .eq("id", problemId)
      .eq("is_published", true)
      .single()

    if (problemError || !problem) {
      return NextResponse.json(
        { error: "Problem not found" },
        { status: 404 }
      )
    }

    const sampleTestCases = Array.isArray(problem.sample_test_cases)
      ? problem.sample_test_cases
      : []

    if (sampleTestCases.length === 0) {
      return NextResponse.json(
        { error: "No test cases available" },
        { status: 400 }
      )
    }

    if (sampleTestCases.length !== REQUIRED_PUBLIC_TEST_CASES) {
      return NextResponse.json(
        { error: "Each problem must define exactly 3 public test cases." },
        { status: 400 }
      )
    }

    for (const tc of sampleTestCases) {
      if (!tc || typeof tc.input !== "string" || typeof tc.output !== "string") {
        return NextResponse.json({ error: "Invalid test case format" }, { status: 400 })
      }
      if (tc.input.length > MAX_INPUT_LENGTH) {
        return NextResponse.json(
          { error: "Test case input too large" },
          { status: 400 }
        )
      }
    }

    // Execute against sample test cases
    const timeLimit = problem.time_limit_ms ? Math.ceil(problem.time_limit_ms / 1000) : 5
    const result = await executeCodeAgainstTestCases(
      code,
      language as ProgrammingLanguage,
      sampleTestCases,
      timeLimit
    )

    return NextResponse.json(result)
  } catch (error) {
    console.error("Run error:", error)
    return NextResponse.json(
      { error: "Failed to execute code" },
      { status: 500 }
    )
  }
}
