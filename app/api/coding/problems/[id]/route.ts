import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("coding_problems")
      .select("*")
      .eq("id", id)
      .eq("is_published", true)
      .single()

    if (error || !data) {
      return NextResponse.json(
        { error: "Problem not found" },
        { status: 404 }
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching problem:", error)
    return NextResponse.json(
      { error: "Failed to fetch problem" },
      { status: 500 }
    )
  }
}
