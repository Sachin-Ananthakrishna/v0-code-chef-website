import { createClient, createServiceRoleClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { verifyAdminRequest } from "@/lib/admin/session"

// GET all problems (for admin)
export async function GET(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const supabase = createServiceRoleClient()

    const { data, error } = await supabase
      .from("coding_problems")
      .select("id, title, description, difficulty, is_published, max_score")
      .order("created_at", { ascending: false })

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(data || [])
  } catch (error) {
    console.error("Error fetching problems:", error)
    return NextResponse.json(
      { error: "Failed to fetch problems" },
      { status: 500 }
    )
  }
}

// POST create new problem
export async function POST(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const supabase = createServiceRoleClient()
    const {
      title,
      description,
      constraints,
      difficulty,
      max_score,
      sample_test_cases,
      hidden_test_cases,
      solution_code,
    } = await req.json()

    // Validation
    if (
      !title ||
      !description ||
      !constraints ||
      !difficulty ||
      !max_score ||
      !sample_test_cases ||
      !hidden_test_cases ||
      !solution_code
    ) {
      return NextResponse.json(
        { error: "Missing required fields: title, description, constraints, difficulty, max_score, test cases, and solution code are all required" },
        { status: 400 }
      )
    }

    if (!Array.isArray(sample_test_cases) || sample_test_cases.length === 0) {
      return NextResponse.json(
        { error: "At least one sample test case is required" },
        { status: 400 }
      )
    }

    if (!Array.isArray(hidden_test_cases) || hidden_test_cases.length === 0) {
      return NextResponse.json(
        { error: "At least one hidden test case is required" },
        { status: 400 }
      )
    }

    // Validate test cases have input and output
    for (let tc of sample_test_cases) {
      if (!tc.input || !tc.output) {
        return NextResponse.json(
          { error: "All sample test cases must have input and output" },
          { status: 400 }
        )
      }
    }

    for (let tc of hidden_test_cases) {
      if (!tc.input || !tc.output) {
        return NextResponse.json(
          { error: "All hidden test cases must have input and output" },
          { status: 400 }
        )
      }
    }

    const { data, error } = await supabase
      .from("coding_problems")
      .insert({
        title,
        description,
        difficulty,
        max_score,
        sample_test_cases,
        hidden_test_cases,
        constraints,
        solution_code,
        is_published: false,
      })
      .select()
      .single()

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error creating problem:", error)
    return NextResponse.json(
      { error: "Failed to create problem: " + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    )
  }
}
