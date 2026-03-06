import { Navbar } from "@/components/navbar"
import { Bubbles } from "@/components/ocean/bubbles"
import { BugFooter } from "@/components/bug-footer"
import { CompetitionGuard } from "@/components/competition-guard"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative min-h-svh ocean-gradient">
      <CompetitionGuard />
      <Bubbles count={12} />
      <Navbar />
      <main className="relative z-10">{children}</main>
      <BugFooter />
    </div>
  )
}
