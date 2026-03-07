"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"

export default function IntroPage() {
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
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
          maxWidth: "100vw",
          maxHeight: "100vh",
          width: "auto",
          height: "auto",
          objectFit: "contain",
          display: "block",
        }}
        // Prevent all user interactions with the video timeline
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  )
}
