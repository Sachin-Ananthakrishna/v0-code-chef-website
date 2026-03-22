"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

export default function IntroPage() {
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const checkAuthAndPlay = async () => {
      try {
        const supabase = createClient()
        const { data, error } = await supabase.auth.getUser()

        if (error || !data?.user) {
          router.replace("/auth/login")
          return
        }

        const roundResponse = await fetch("/api/competition/state", { cache: "no-store" })
        if (roundResponse.ok) {
          const roundState = await roundResponse.json()
          if (roundState.activeRound === "round2") {
            router.replace("/dashboard/coding")
            return
          }
          if (roundState.activeRound === "none") {
            router.replace("/dashboard/rules")
            return
          }
        }

        const video = videoRef.current
        if (!video) return

        // Attempt autoplay — browsers may block it without user gesture;
        // on failure we redirect immediately so the flow is never stuck.
        const playPromise = video.play()
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            router.replace("/dashboard/rules")
          })
        }
      } catch (err) {
        console.error("[IntroPage] Auth check failed:", err)
        router.replace("/auth/login")
      }
    }

    checkAuthAndPlay()
  }, [router])

  const handleEnded = () => {
    router.replace("/dashboard/rules")
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "#000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        overflow: "hidden",
      }}
    >
      <video
        ref={videoRef}
        src="/website_intro.mp4"
        onEnded={handleEnded}
        autoPlay
        playsInline
        muted
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
        }}
        // Prevent all user interactions with the video timeline
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  )
}
