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

const deriveSubmissionStatus = (
  testResults: Array<{ passed: boolean; error?: string }>
):
  | "success"
  | "compilation_error"
  | "runtime_error"
  | "timeout"
  | "wrong_answer" => {
  if (testResults.length > 0 && testResults.every((r) => r.passed)) {
    return "success"
  }

  const firstError =
    testResults.find((r) => !r.passed && r.error)?.error?.toLowerCase() ?? ""

  if (firstError.includes("compile")) {
    return "compilation_error"
  }

  if (firstError.includes("runtime")) {
    return "runtime_error"
  }

  if (firstError.includes("time limit") || firstError.includes("timeout")) {
    return "timeout"
  }

  return "wrong_answer"
}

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
      return NextResponse.json(
        { error: "Unsupported language" },
        { status: 400 }
      )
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

    const { data: existingSubmission, error: existingSubmissionError } = await supabase
      .from("coding_submissions")
      .select("id")
      .eq("team_id", user.id)
      .eq("problem_id", problemId)
      .limit(1)
      .maybeSingle()

    if (existingSubmissionError) {
      console.error("Existing submission check error:", existingSubmissionError)
      return NextResponse.json(
        { error: "Failed to validate submission eligibility" },
        { status: 500 }
      )
    }

    if (existingSubmission) {
      return NextResponse.json(
        { error: "You have already submitted this problem" },
        { status: 409 }
      )
    }

    const { data: problem, error: problemError } = await supabase
      .from("coding_problems")
      .select("id, is_published, sample_test_cases, hidden_test_cases, difficulty, time_limit_ms")
      .eq("id", problemId)
      .eq("is_published", true)
      .single()

    if (problemError || !problem) {
      return NextResponse.json({ error: "Problem not found" }, { status: 404 })
    }

    const sampleTestCases = Array.isArray(problem.sample_test_cases)
      ? problem.sample_test_cases
      : []
    const hiddenTestCases = Array.isArray(problem.hidden_test_cases)
      ? problem.hidden_test_cases
      : []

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

    for (const testCase of allTestCases) {
      if (
        !testCase ||
        typeof testCase.input !== "string" ||
        typeof testCase.output !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid test case format" },
          { status: 400 }
        )
      }

      if (testCase.input.length > MAX_INPUT_LENGTH) {
        return NextResponse.json(
          { error: "Test case input too large" },
          { status: 400 }
        )
      }
    }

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

    const { data: submission, error: submitError } = await supabase
      .from("coding_submissions")
      .insert([
        {
          team_id: user.id,
          problem_id: problemId,
          programming_language: language,
          source_code: code,
          status: deriveSubmissionStatus(executionResult.testResults),
          test_cases_passed: scoreBreakdown.totalPassed,
          total_test_cases: scoreBreakdown.totalTests,
          execution_time_ms: Math.round(executionResult.totalExecutionTime),
          memory_used_mb: null,
          score: scoreBreakdown.totalScore,
          submission_timestamp: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (submitError || !submission) {
      console.error("Final submit error:", submitError)
      return NextResponse.json(
        { error: "Failed to save submission" },
        { status: 500 }
      )
    }

    let { data: leaderboardRow, error: leaderboardReadError } = await supabase
      .from("leaderboard")
      .select("team_id, round1_score, round2_score, round1_penalties, round2_penalties")
      .eq("team_id", user.id)
      .maybeSingle()

    if (leaderboardReadError) {
      console.error("Leaderboard read error:", leaderboardReadError)
      return NextResponse.json(
        { error: "Failed to update leaderboard" },
        { status: 500 }
      )
    }

    if (!leaderboardRow) {
      const { data: insertedRow, error: leaderboardInsertError } = await supabase
        .from("leaderboard")
        .insert({
          team_id: user.id,
          round1_score: 0,
          round2_score: 0,
          round1_penalties: 0,
          round2_penalties: 0,
        })
        .select("team_id, round1_score, round2_score, round1_penalties, round2_penalties")
        .single()

      if (leaderboardInsertError || !insertedRow) {
        console.error("Leaderboard ensure error:", leaderboardInsertError)
        return NextResponse.json(
          { error: "Failed to update leaderboard" },
          { status: 500 }
        )
      }

      leaderboardRow = insertedRow
    }

    const currentRound2Score = leaderboardRow.round2_score ?? 0
    const newScore = scoreBreakdown.totalScore
    const nextRound2Score = currentRound2Score + newScore

    console.log("DB score:", currentRound2Score)
    console.log("New score:", newScore)

    console.log("[FinalSubmit] Round 2 score before update:", {
      teamId: user.id,
      currentRound2Score,
      incrementBy: newScore,
      nextRound2Score,
    })

    const { error: leaderboardUpdateError } = await supabase
      .from("leaderboard")
      .update({ round2_score: nextRound2Score, updated_at: new Date().toISOString() })
      .eq("team_id", user.id)

    if (leaderboardUpdateError) {
      console.error("Leaderboard update error:", leaderboardUpdateError)
      return NextResponse.json(
        { error: "Failed to update leaderboard" },
        { status: 500 }
      )
    }

    const { data: updatedLeaderboardRow, error: leaderboardAfterReadError } = await supabase
      .from("leaderboard")
      .select("round2_score")
      .eq("team_id", user.id)
      .single()

    if (leaderboardAfterReadError || !updatedLeaderboardRow) {
      console.error("Leaderboard after-update read error:", leaderboardAfterReadError)
      return NextResponse.json(
        { error: "Failed to verify leaderboard update" },
        { status: 500 }
      )
    }

    console.log("[FinalSubmit] Round 2 score after update:", {
      teamId: user.id,
      round2Score: updatedLeaderboardRow.round2_score ?? 0,
    })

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
      submission,
      leaderboardRound2Score: updatedLeaderboardRow.round2_score ?? nextRound2Score,
    })
  } catch (error) {
    console.error("Final submit error:", error)
    return NextResponse.json(
      { error: "Failed to submit final answer" },
      { status: 500 }
    )
  }
}
