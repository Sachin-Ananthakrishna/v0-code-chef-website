"use client"

import { useEffect, useState } from "react"

interface Bubble {
  id: number
  left: number
  size: number
  duration: number
  delay: number
  opacity: number
}

export function Bubbles({ count = 20 }: { count?: number }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([])

  useEffect(() => {
    const generated: Bubble[] = Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.random() * 12 + 4,
      duration: Math.random() * 12 + 8,
      delay: Math.random() * 10,
      opacity: Math.random() * 0.3 + 0.1,
    }))
    setBubbles(generated)
  }, [count])

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {bubbles.map((bubble) => (
        <div
          key={bubble.id}
          className="absolute rounded-full animate-bubble-rise"
          style={{
            left: `${bubble.left}%`,
            width: `${bubble.size}px`,
            height: `${bubble.size}px`,
            animationDuration: `${bubble.duration}s`,
            animationDelay: `${bubble.delay}s`,
            opacity: bubble.opacity,
            background: `radial-gradient(circle at 30% 30%, rgba(56, 189, 248, 0.6), rgba(20, 184, 166, 0.2))`,
            boxShadow: `0 0 ${bubble.size}px rgba(56, 189, 248, 0.3)`,
          }}
        />
      ))}
    </div>
  )
}
