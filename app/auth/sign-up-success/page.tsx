"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, Anchor } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Bubbles } from "@/components/ocean/bubbles"

export default function SignUpSuccessPage() {
  const router = useRouter()

  // Auto-redirect to login after 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      router.push("/auth/login")
    }, 5000)
    return () => clearTimeout(timer)
  }, [router])

  return (
    <div className="relative flex min-h-svh items-center justify-center ocean-gradient overflow-hidden">
      <Bubbles count={10} />
      <div className="relative z-10 mx-auto max-w-md px-4 text-center">
        <div className="glass rounded-2xl p-10">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10 ring-2 ring-green-500/30">
            <CheckCircle2 className="h-10 w-10 text-green-400" />
          </div>
          <h1 className="mb-3 text-2xl font-bold text-foreground">
            Registration Successful!
          </h1>
          <p className="mb-2 text-muted-foreground leading-relaxed">
            Your team has been registered. You can now log in to participate in
            the competition.
          </p>
          <p className="mb-8 text-xs text-muted-foreground/60">
            Redirecting you to the login page in 5 seconds…
          </p>
          <Button asChild className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold">
            <Link href="/auth/login" className="flex items-center justify-center gap-2">
              <Anchor className="h-4 w-4" />
              Go to Login
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
