"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { MessageSquare } from "lucide-react"

interface Message {
  id: string
  content: string
}

export function AdminMessageListener() {
  const pathname = usePathname()
  const [queue, setQueue] = useState<Message[]>([])
  const [current, setCurrent] = useState<Message | null>(null)
  const lastCheckedRef = useRef<string>(new Date().toISOString())
  const userIdRef = useRef<string | null>(null)

  // Don't run on the intro video page
  const isActive = pathname !== "/dashboard/intro"

  // Get current user ID once on mount
  useEffect(() => {
    if (!isActive) return
    const fetchUser = async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) userIdRef.current = user.id
    }
    fetchUser()
  }, [isActive])

  // Poll for new messages every 5 seconds
  useEffect(() => {
    if (!isActive) return

    const poll = async () => {
      const userId = userIdRef.current
      if (!userId) return

      const supabase = createClient()
      const since = lastCheckedRef.current

      // Update ref BEFORE the query so we don't miss messages during the query
      lastCheckedRef.current = new Date().toISOString()

      const { data } = await supabase
        .from("messages")
        .select("id, content")
        .or(`team_id.is.null,team_id.eq.${userId}`)
        .gt("created_at", since)
        .order("created_at")

      if (data && data.length > 0) {
        setQueue((prev) => [...prev, ...data])
      }
    }

    // Delay first poll slightly to allow userIdRef to be populated
    const initial = setTimeout(poll, 1500)
    const interval = setInterval(poll, 5000)
    return () => {
      clearTimeout(initial)
      clearInterval(interval)
    }
  }, [isActive])

  // Show next message when current is dismissed
  useEffect(() => {
    if (!current && queue.length > 0) {
      const [next, ...rest] = queue
      setCurrent(next)
      setQueue(rest)
    }
  }, [current, queue])

  if (!current) return null

  return (
    <Dialog
      open={true}
      onOpenChange={() => setCurrent(null)}
    >
      <DialogContent
        className="sm:max-w-sm border-primary/30 bg-card"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        showCloseButton={false}
      >
        <DialogHeader>
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/30">
            <MessageSquare className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle className="text-center text-foreground">
            Game Master
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground">
            {current.content}
          </DialogDescription>
        </DialogHeader>

        <Button
          className="mt-2 w-full"
          onClick={() => setCurrent(null)}
        >
          Acknowledged
        </Button>
      </DialogContent>
    </Dialog>
  )
}
