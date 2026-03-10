import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

// GET all problems (for admin)
export async function GET() {
  try {
    const supabase = await createClient()

    // Verify admin access - could add more checks here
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
  try {
    const supabase = await createClient()
    const { title, description, difficulty, max_score } = await req.json()

    if (!title || !description || !difficulty || !max_score) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from("coding_problems")
      .insert({
        title,
        description,
        difficulty,
        max_score,
        sample_test_cases: [],
        hidden_test_cases: [],
        is_published: false,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error creating problem:", error)
    return NextResponse.json(
      { error: "Failed to create problem" },
      { status: 500 }
    )
  }
}
