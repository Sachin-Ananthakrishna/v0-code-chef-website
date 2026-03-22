import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getRoundState } from "@/lib/round-state"
import { questions } from "@/lib/questions"

interface SubmitQuestionPayload {
  questionId?: number
  selectedOption?: string
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const roundState = await getRoundState(supabase)
    if (roundState.activeRound !== "round1") {
      return NextResponse.json(
        { error: "Round 1 is not active." },
        { status: 403 }
      )
    }

    const payload = (await req.json()) as SubmitQuestionPayload
    const questionId = Number(payload.questionId)
    const selectedOption = (payload.selectedOption ?? "").trim()

    if (!Number.isInteger(questionId) || questionId < 1) {
      return NextResponse.json(
        { error: "Invalid questionId." },
        { status: 400 }
      )
    }

    if (!selectedOption) {
      return NextResponse.json(
        { error: "selectedOption is required." },
        { status: 400 }
      )
    }

    const question = questions.find((q) => q.id === questionId)
    if (!question) {
      return NextResponse.json(
        { error: "Question not found." },
        { status: 404 }
      )
    }

    const { data: existingAnswer, error: existingAnswerError } = await supabase
      .from("answers")
      .select("question_id, selected_option, is_correct")
      .eq("team_id", user.id)
      .eq("question_id", questionId)
      .maybeSingle()

    if (existingAnswerError) {
      return NextResponse.json(
        { error: "Failed to verify existing answer." },
        { status: 500 }
      )
    }

    if (existingAnswer) {
      return NextResponse.json({
        alreadyAnswered: true,
        questionId,
        isCorrect: Boolean(existingAnswer.is_correct),
        selectedOption: existingAnswer.selected_option,
        awardedPoints: 0,
      })
    }

    const isCorrect = selectedOption === question.correctAnswer
    const questionPoints = 1

    const { error: insertAnswerError } = await supabase.from("answers").insert({
      team_id: user.id,
      question_id: questionId,
      selected_option: selectedOption,
      is_correct: isCorrect,
    })

    if (insertAnswerError) {
      const code = (insertAnswerError as { code?: string }).code
      if (code === "23505") {
        const { data: duplicateAnswer } = await supabase
          .from("answers")
          .select("question_id, selected_option, is_correct")
          .eq("team_id", user.id)
          .eq("question_id", questionId)
          .maybeSingle()

        return NextResponse.json({
          alreadyAnswered: true,
          questionId,
          isCorrect: Boolean(duplicateAnswer?.is_correct),
          selectedOption: duplicateAnswer?.selected_option ?? selectedOption,
          awardedPoints: 0,
        })
      }

      return NextResponse.json(
        { error: "Failed to save answer." },
        { status: 500 }
      )
    }

    let awardedPoints = 0

    if (isCorrect) {
      let { data: leaderboardEntry, error: leaderboardReadError } = await supabase
        .from("leaderboard")
        .select("team_id, round1_score, round1_penalties, round2_score, round2_penalties")
        .eq("team_id", user.id)
        .maybeSingle()

      if (leaderboardReadError) {
        return NextResponse.json(
          { error: "Failed to read leaderboard." },
          { status: 500 }
        )
      }

      if (!leaderboardEntry) {
        const { data: insertedRow, error: leaderboardInsertError } = await supabase
          .from("leaderboard")
          .insert({
            team_id: user.id,
            round1_score: 0,
            round1_penalties: 0,
            round2_score: 0,
            round2_penalties: 0,
          })
          .select("team_id, round1_score, round1_penalties, round2_score, round2_penalties")
          .single()

        if (leaderboardInsertError || !insertedRow) {
          return NextResponse.json(
            { error: "Failed to initialize leaderboard row." },
            { status: 500 }
          )
        }

        leaderboardEntry = insertedRow
      }

      const currentScore = leaderboardEntry.round1_score ?? 0
      const nextScore = currentScore + questionPoints

      const { error: leaderboardUpdateError } = await supabase
        .from("leaderboard")
        .update({
          round1_score: nextScore,
          updated_at: new Date().toISOString(),
        })
        .eq("team_id", user.id)

      if (leaderboardUpdateError) {
        return NextResponse.json(
          { error: "Failed to update round1 score." },
          { status: 500 }
        )
      }

      awardedPoints = questionPoints
    }

    return NextResponse.json({
      alreadyAnswered: false,
      questionId,
      isCorrect,
      selectedOption,
      awardedPoints,
    })
  } catch (error) {
    console.error("[round1-submit-question] unexpected error:", error)
    return NextResponse.json(
      { error: "Unexpected error while submitting answer." },
      { status: 500 }
    )
  }
}
