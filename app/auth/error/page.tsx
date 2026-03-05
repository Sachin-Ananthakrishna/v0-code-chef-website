import Link from "next/link"
import { Button } from "@/components/ui/button"
import { AlertTriangle } from "lucide-react"

export default function AuthErrorPage() {
  return (
    <div className="flex min-h-svh items-center justify-center ocean-gradient">
      <div className="mx-auto max-w-md px-4 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10 ring-2 ring-destructive/30">
          <AlertTriangle className="h-10 w-10 text-destructive" />
        </div>
        <h1 className="mb-3 text-2xl font-bold text-foreground">
          Authentication Error
        </h1>
        <p className="mb-8 text-muted-foreground leading-relaxed">
          Something went wrong during authentication. Please try again.
        </p>
        <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Link href="/auth/login">Back to Login</Link>
        </Button>
      </div>
    </div>
  )
}
