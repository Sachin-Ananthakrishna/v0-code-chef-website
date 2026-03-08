"use client"

import { useEffect, useState } from "react"

interface BinaryParticle {
  id: number
  left: number
  size: number
  duration: number
  delay: number
  opacity: number
  digit: "0" | "1"
}

export function Bubbles({ count = 20 }: { count?: number }) {
  const [particles, setParticles] = useState<BinaryParticle[]>([])

  useEffect(() => {
    const generated: BinaryParticle[] = Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.random() * 10 + 10, // font-size 10–20px
      duration: Math.random() * 12 + 8,
      delay: Math.random() * 10,
      opacity: Math.random() * 0.25 + 0.08,
      digit: Math.random() > 0.5 ? "1" : "0",
    }))
    setParticles(generated)
  }, [count])

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute font-mono animate-bubble-rise select-none"
          style={{
            left: `${p.left}%`,
            fontSize: `${p.size}px`,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            opacity: p.opacity,
            color: `rgba(56, 189, 248, 0.9)`,
            textShadow: `0 0 ${p.size}px rgba(56, 189, 248, 0.5)`,
          }}
        >
          {p.digit}
        </span>
      ))}
    </div>
  )
}
