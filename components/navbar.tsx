"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { LogOut, Anchor } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type ActiveRound = "round1" | "round2" | "none"

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [activeRound, setActiveRound] = useState<ActiveRound>("none")

  useEffect(() => {
    let mounted = true

    const loadRoundState = async () => {
      try {
        const response = await fetch("/api/competition/state", { cache: "no-store" })
        if (!response.ok) return
        const data = await response.json()
        if (!mounted) return
        setActiveRound((data.activeRound ?? "none") as ActiveRound)
      } catch {
        // Ignore transient failures.
      }
    }

    loadRoundState()
    const interval = setInterval(loadRoundState, 5000)
    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [])

  const navItems = useMemo(() => {
    if (activeRound === "round2") {
      return [
        { href: "/dashboard/coding", label: "Round 2" },
        { href: "/dashboard/leaderboard", label: "Leaderboard" },
        { href: "/dashboard/about", label: "About" },
      ]
    }

    return [
      { href: "/dashboard", label: "Round 1" },
      { href: "/dashboard/leaderboard", label: "Leaderboard" },
      { href: "/dashboard/about", label: "About" },
    ]
  }, [activeRound])

  const homeHref = activeRound === "round2" ? "/dashboard/coding" : "/dashboard"

  // Hide navbar on intro and rules pages — they have their own full-screen UI
  if (pathname === "/dashboard/intro" || pathname === "/dashboard/rules") return null

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/auth/login")
  }

  return (
    <header className="sticky top-0 z-50 glass-strong">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href={homeHref} className="flex items-center gap-2">
          <Anchor className="h-6 w-6 text-primary" />
          <span className="text-lg font-bold tracking-tight text-foreground">
            CODE CHEF
          </span>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : item.href === "/dashboard/coding"
                ? pathname.startsWith("/dashboard/coding")
                : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="text-muted-foreground hover:text-foreground"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  )
}
