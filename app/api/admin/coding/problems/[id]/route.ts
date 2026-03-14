import { createServiceRoleClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { verifyAdminRequest } from "@/lib/admin/session"

// PUT update problem
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Handle both sync and async params (for Next.js compatibility)
    let id: string
    if (params instanceof Promise) {
      const resolvedParams = await params
      id = resolvedParams.id
    } else {
      id = params.id
    }

    console.log("PUT /api/admin/coding/problems/[id]")
    console.log("  params type:", params instanceof Promise ? "Promise" : "Object")
    console.log("  id value:", JSON.stringify(id))
    console.log("  id type:", typeof id)
    console.log("  id length:", id?.length)

    if (!id || typeof id !== "string") {
      console.error("  ERROR: ID is required and must be string")
      return NextResponse.json({ error: "Invalid problem ID: ID is required and must be string" }, { status: 400 })
    }

    if (!uuidRegex.test(id)) {
      console.error("  ERROR: ID does not match UUID format. Testing against:", uuidRegex)
      console.error("    Actual ID:", id)
      return NextResponse.json(
        { error: `Invalid problem ID format. Expected UUID format, got: "${id}"` },
        { status: 400 }
      )
    }

    console.log("  ID validation passed")

    const supabase = createServiceRoleClient()
    const body = await req.json()
    console.log("  Request body:", body)

    if (!body || Object.keys(body).length === 0) {
      console.error("  ERROR: Empty request body")
      return NextResponse.json({ error: "No fields to update" }, { status: 400 })
    }

    console.log("  Attempting Supabase update...")
    const { data, error } = await supabase
      .from("coding_problems")
      .update(body)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      const errorMessage =
        (error as any)?.message ||
        (typeof error === "string" ? error : undefined) ||
        "Unknown error"

      console.error("  Supabase update error:", error)
      console.error("  Error message:", errorMessage)

      return NextResponse.json(
        { error: errorMessage, details: error },
        { status: 400 }
      )
    }

    console.log("  Update successful:", data)
    return NextResponse.json(data)
  } catch (error) {
    console.error("Error updating problem:", error)
    return NextResponse.json(
      { error: "Failed to update problem" },
      { status: 500 }
    )
  }
}

// DELETE problem
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Handle both sync and async params (for Next.js compatibility)
    let id: string
    if (params instanceof Promise) {
      const resolvedParams = await params
      id = resolvedParams.id
    } else {
      id = params.id
    }

    console.log("DELETE /api/admin/coding/problems/[id]")
    console.log("  params type:", params instanceof Promise ? "Promise" : "Object")
    console.log("  id value:", JSON.stringify(id))

    if (!id || typeof id !== "string") {
      console.error("  ERROR: ID is required and must be string")
      return NextResponse.json({ error: "Invalid problem ID: ID is required and must be string" }, { status: 400 })
    }

    if (!uuidRegex.test(id)) {
      console.error("  ERROR: ID does not match UUID format")
      return NextResponse.json(
        { error: `Invalid problem ID format. Expected UUID format, got: "${id}"` },
        { status: 400 }
      )
    }

    console.log("  ID validation passed")

    const supabase = createServiceRoleClient()

    console.log("  Attempting Supabase delete...")
    const { error } = await supabase
      .from("coding_problems")
      .delete()
      .eq("id", id)

    if (error) {
      const errorMessage =
        (error as any)?.message ||
        (typeof error === "string" ? error : undefined) ||
        "Unknown error"

      console.error("  Supabase delete error:", error)
      console.error("  Error message:", errorMessage)

      return NextResponse.json(
        { error: errorMessage, details: error },
        { status: 400 }
      )
    }

    console.log("  Delete successful")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting problem:", error)
    return NextResponse.json(
      { error: "Failed to delete problem" },
      { status: 500 }
    )
  }
}
