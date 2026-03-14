import { Navbar } from "@/components/navbar"
import { Bubbles } from "@/components/ocean/bubbles"
import { BugFooter } from "@/components/bug-footer"
import { CompetitionGuard } from "@/components/competition-guard"
import { AdminMessageListener } from "@/components/admin-message-listener"

import { RequireAuth } from "@/components/require-auth"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative min-h-svh ocean-gradient">
      <CompetitionGuard />
      <AdminMessageListener />
      <Bubbles count={12} />
      <Navbar />
      <main className="relative z-10">
        <RequireAuth>{children}</RequireAuth>
      </main>
      <BugFooter />
    </div>
  )
}
