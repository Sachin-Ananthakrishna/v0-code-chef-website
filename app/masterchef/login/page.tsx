"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Terminal, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function AdminLoginPage() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? "Authentication failed")
        return
      }

      router.push("/masterchef/dashboard")
    } catch {
      setError("Connection error. Try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-black">
      {/* Green grid overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: `linear-gradient(rgba(0,255,65,0.04) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(0,255,65,0.04) 1px, transparent 1px)`,
          backgroundSize: "44px 44px",
        }}
      />

      {/* Scanline effect */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-green-950/5 to-transparent" />

      <div className="relative z-10 w-full max-w-sm px-4">
        <div className="rounded-lg border border-green-500/30 bg-black/90 p-8 shadow-2xl shadow-green-900/20">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg border border-green-500/40 bg-green-500/10">
              <Terminal className="h-7 w-7 text-green-400" />
            </div>
            <h1 className="font-mono text-lg font-bold text-green-400">
              GAME MASTER ACCESS
            </h1>
            <p className="mt-1 font-mono text-xs text-green-700">
              ⚠ Authorized personnel only
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="grid gap-1.5">
              <Label className="font-mono text-xs uppercase tracking-widest text-green-700">
                Username
              </Label>
              <Input
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="_"
                className="border-green-500/30 bg-black font-mono text-green-300 placeholder:text-green-900 focus-visible:ring-green-500/50"
              />
            </div>

            <div className="grid gap-1.5">
              <Label className="font-mono text-xs uppercase tracking-widest text-green-700">
                Password
              </Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="_"
                  className="border-green-500/30 bg-black pr-10 font-mono text-green-300 placeholder:text-green-900 focus-visible:ring-green-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-green-700 hover:text-green-500"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded border border-red-500/30 bg-red-950/30 px-3 py-2 font-mono text-xs text-red-400">
                ERROR: {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="border border-green-500/40 bg-green-500/10 font-mono text-green-400 hover:bg-green-500/20 hover:text-green-300 disabled:opacity-50"
            >
              {loading ? "> AUTHENTICATING..." : "> AUTHENTICATE"}
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center font-mono text-xs text-green-900">
          CODE CHEF — SENTIA · Zerone, MITE
        </p>
      </div>
    </div>
  )
}
