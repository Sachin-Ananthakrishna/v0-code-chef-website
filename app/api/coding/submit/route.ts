import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { executeCodeAgainstTestCases } from "@/lib/online-compiler"
import { calculateRound2DifficultyScore } from "@/lib/coding/scoring"
import { isValidLanguage, ProgrammingLanguage } from "@/lib/coding/language-config"
import { ensureTeamCanAccessRound2 } from "@/lib/coding/round2"

const MAX_CODE_LENGTH = 120_000
const REQUIRED_PUBLIC_TEST_CASES = 3
const REQUIRED_HIDDEN_TEST_CASES = 3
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

    // Get current user
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const access = await ensureTeamCanAccessRound2(supabase, user.id)
    if (!access.allowed) {
      return NextResponse.json(
        { error: access.reason ?? "Forbidden" },
        { status: 403 }
      )
    }

    // Get problem with all test cases
    const { data: problem, error: problemError } = await supabase
      .from("coding_problems")
      .select("id, is_published, sample_test_cases, hidden_test_cases, difficulty, time_limit_ms")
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
    const hiddenTestCases = Array.isArray(problem.hidden_test_cases)
      ? problem.hidden_test_cases
      : []

    if (hiddenTestCases.length === 0) {
      return NextResponse.json(
        { error: "No hidden test cases available" },
        { status: 400 }
      )
    }

    if (sampleTestCases.length !== REQUIRED_PUBLIC_TEST_CASES) {
      return NextResponse.json(
        { error: "Each problem must define exactly 3 public test cases." },
        { status: 400 }
      )
    }

    if (hiddenTestCases.length !== REQUIRED_HIDDEN_TEST_CASES) {
      return NextResponse.json(
        { error: "Each problem must define exactly 3 hidden test cases." },
        { status: 400 }
      )
    }

    const allTestCases = [...sampleTestCases, ...hiddenTestCases]

    if (allTestCases.length === 0) {
      return NextResponse.json(
        { error: "No test cases available" },
        { status: 400 }
      )
    }

    const validateTestCases = (testCases: any[]) => {
      for (const tc of testCases) {
        if (!tc || typeof tc.input !== "string" || typeof tc.output !== "string") {
          return false
        }
        if (tc.input.length > MAX_INPUT_LENGTH) {
          return false
        }
      }
      return true
    }

    if (!validateTestCases(allTestCases)) {
      return NextResponse.json(
        { error: "Invalid test case format" },
        { status: 400 }
      )
    }

    // Execute against all test cases (sample + hidden). For UI, we will hide hidden tests.
    const timeLimit = problem.time_limit_ms ? Math.ceil(problem.time_limit_ms / 1000) : 5
    const executionResult = await executeCodeAgainstTestCases(
      code,
      language as ProgrammingLanguage,
      allTestCases,
      timeLimit
    )

    const publicResults = executionResult.testResults.slice(0, sampleTestCases.length)
    const hiddenResults = executionResult.testResults.slice(sampleTestCases.length)

    const publicPassed = publicResults.filter((r) => r.passed).length
    const hiddenPassed = hiddenResults.filter((r) => r.passed).length

    const scoreBreakdown = calculateRound2DifficultyScore(
      problem.difficulty,
      publicPassed,
      publicResults.length,
      hiddenPassed,
      hiddenResults.length
    )

    // Hide hidden test case details in response to prevent leaking hidden inputs/outputs
    const visibleResults = executionResult.testResults.map((result, idx) => {
      const isHidden = idx >= sampleTestCases.length
      if (!isHidden) return result

      return {
        ...result,
        input: "[hidden]",
        expectedOutput: "[hidden]",
        actualOutput: result.actualOutput ? "[hidden]" : "",
      }
    })

    return NextResponse.json({
      ...executionResult,
      testResults: visibleResults,
      passedSummary: `Passed ${scoreBreakdown.totalPassed} out of ${scoreBreakdown.totalTests} test cases`,
      score: scoreBreakdown.totalScore,
      scoreBreakdown,
      difficulty: problem.difficulty,
      canFinalSubmit: true,
    })
  } catch (error) {
    console.error("Submit error:", error)
    return NextResponse.json(
      { error: "Failed to submit code" },
      { status: 500 }
    )
  }
}
