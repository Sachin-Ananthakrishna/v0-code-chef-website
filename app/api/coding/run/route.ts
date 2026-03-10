import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { executeCodeAgainstTestCases } from "@/lib/judge0"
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

    // Get problem with sample test cases only
    const supabase = await createClient()
    const { data: problem, error: problemError } = await supabase
      .from("coding_problems")
      .select("id, sample_test_cases, time_limit_ms")
      .eq("id", problemId)
      .single()

    if (problemError || !problem) {
      return NextResponse.json(
        { error: "Problem not found" },
        { status: 404 }
      )
    }

    // Extract sample test cases
    const sampleTestCases = problem.sample_test_cases || []
    if (sampleTestCases.length === 0) {
      return NextResponse.json(
        { error: "No test cases available" },
        { status: 400 }
      )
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
