import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { executeCodeAgainstTestCases } from "@/lib/judge0"
import { calculateScore } from "@/lib/coding/scoring"
import { ProgrammingLanguage } from "@/lib/coding/language-config"

export async function POST(req: NextRequest) {
  try {
    const { problemId, code, language } = await req.json()

    if (!problemId || !code || !language) {
      return NextResponse.json(
        { error: "Missing required fields" },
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

    // Get problem with all test cases
    const { data: problem, error: problemError } = await supabase
      .from("coding_problems")
      .select("id, sample_test_cases, hidden_test_cases, max_score, time_limit_ms")
      .eq("id", problemId)
      .single()

    if (problemError || !problem) {
      return NextResponse.json(
        { error: "Problem not found" },
        { status: 404 }
      )
    }

    // Combine sample and hidden test cases
    const allTestCases = [
      ...problem.sample_test_cases,
      ...problem.hidden_test_cases,
    ]

    if (allTestCases.length === 0) {
      return NextResponse.json(
        { error: "No test cases available" },
        { status: 400 }
      )
    }

    // Execute against all test cases
    const timeLimit = problem.time_limit_ms ? Math.ceil(problem.time_limit_ms / 1000) : 5
    const executionResult = await executeCodeAgainstTestCases(
      code,
      language as ProgrammingLanguage,
      allTestCases,
      timeLimit
    )

    // Calculate score
    const score = calculateScore(
      executionResult.testResults.filter((r) => r.passed).length,
      executionResult.testResults.length,
      problem.max_score
    )

    // Save submission to database
    const { data: submission, error: submitError } = await supabase
      .from("coding_submissions")
      .upsert(
        {
          team_id: user.id,
          problem_id: problemId,
          programming_language: language,
          source_code: code,
          status: score > 0 ? (executionResult.testResults.every((r) => r.passed) ? "success" : "partial") : "compilation_error",
          test_cases_passed: executionResult.testResults.filter((r) => r.passed).length,
          total_test_cases: executionResult.testResults.length,
          execution_time_ms: Math.round(executionResult.totalExecutionTime),
          score,
          submission_timestamp: new Date().toISOString(),
        },
        { onConflict: "team_id,problem_id" }
      )
      .select()
      .single()

    if (submitError) {
      console.error("Submit error:", submitError)
      return NextResponse.json(
        { error: "Failed to save submission" },
        { status: 500 }
      )
    }

    return NextResponse.json({
      ...executionResult,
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
