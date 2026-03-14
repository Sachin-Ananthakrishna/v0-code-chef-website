"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [isAuthed, setIsAuthed] = useState(false)

  useEffect(() => {
    const check = async () => {
      try {
        const supabase = createClient()
        const { data, error } = await supabase.auth.getUser()

        if (error) {
          console.error("[RequireAuth] Auth check error:", error.message)
          router.replace("/auth/login")
          setIsAuthed(false)
          setChecking(false)
          return
        }

        if (!data?.user) {
          router.replace("/auth/login")
          setIsAuthed(false)
          setChecking(false)
          return
        }

        // User is authenticated
        setIsAuthed(true)
        setChecking(false)
      } catch (err) {
        console.error("[RequireAuth] Unexpected error:", err)
        router.replace("/auth/login")
        setIsAuthed(false)
        setChecking(false)
      }
    }

    check()
  }, [router])

  // Show loading state while checking authentication
  if (checking) {
    return <div className="min-h-svh" />
  }

  // Only render children if authenticated
  return isAuthed ? <>{children}</> : null
}

