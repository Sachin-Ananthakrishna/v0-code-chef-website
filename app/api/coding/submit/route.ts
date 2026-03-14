import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { executeCodeAgainstTestCases } from "@/lib/judge0"
import { calculateScore } from "@/lib/coding/scoring"
import { isValidLanguage, ProgrammingLanguage } from "@/lib/coding/language-config"
import { ensureTeamCanAccessRound2 } from "@/lib/coding/round2"

const MAX_CODE_LENGTH = 120_000
const MAX_TEST_CASES = 50
const MAX_INPUT_LENGTH = 10_000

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
      .select("id, is_published, sample_test_cases, hidden_test_cases, max_score, time_limit_ms")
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

    const allTestCases = [...sampleTestCases, ...hiddenTestCases]

    if (allTestCases.length === 0) {
      return NextResponse.json(
        { error: "No test cases available" },
        { status: 400 }
      )
    }

    if (allTestCases.length > MAX_TEST_CASES) {
      return NextResponse.json(
        { error: "Too many test cases" },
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

    const passedCount = executionResult.testResults.filter((r) => r.passed).length
    const score = calculateScore(passedCount, executionResult.testResults.length, problem.max_score)

    // Store submission
    const { data: submission, error: submitError } = await supabase
      .from("coding_submissions")
      .insert([
        {
          team_id: user.id,
          problem_id: problemId,
          programming_language: language,
          source_code: code,
          status:
            score > 0
              ? executionResult.testResults.every((r) => r.passed)
                ? "success"
                : "partial"
              : "compilation_error",
          test_cases_passed: passedCount,
          total_test_cases: executionResult.testResults.length,
          execution_time_ms: Math.round(executionResult.totalExecutionTime),
          memory_used_mb: executionResult.memoryUsed,
          score,
          submission_timestamp: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (submitError) {
      console.error("Submit error:", submitError)
      return NextResponse.json(
        { error: "Failed to save submission" },
        { status: 500 }
      )
    }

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
      score,
      maxScore: problem.max_score,
      submission,
    })
  } catch (error) {
    console.error("Submit error:", error)
    return NextResponse.json(
      { error: "Failed to submit code" },
      { status: 500 }
    )
  }
}
