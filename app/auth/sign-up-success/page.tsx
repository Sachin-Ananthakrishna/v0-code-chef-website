import { Anchor, Mail } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function SignUpSuccessPage() {
  return (
    <div className="flex min-h-svh items-center justify-center ocean-gradient">
      <div className="mx-auto max-w-md px-4 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 ring-2 ring-primary/30">
          <Mail className="h-10 w-10 text-primary" />
        </div>
        <h1 className="mb-3 text-2xl font-bold text-foreground">
          Check Your Email
        </h1>
        <p className="mb-8 text-muted-foreground leading-relaxed">
          We sent a confirmation link to your email. Click the link to confirm your account and start the treasure hunt.
        </p>
        <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Link href="/auth/login" className="flex items-center gap-2">
            <Anchor className="h-4 w-4" />
            Back to Login
          </Link>
        </Button>
      </div>
    </div>
  )
}
