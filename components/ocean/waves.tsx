"use client"

export function Waves() {
  return (
    <div className="absolute bottom-0 left-0 right-0 h-24 overflow-hidden z-0" aria-hidden="true">
      <svg
        className="absolute bottom-0 w-[200%] h-24 animate-wave opacity-20"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        <path
          d="M0,60 C360,120 720,0 1080,60 C1260,90 1440,40 1440,60 L1440,120 L0,120 Z"
          fill="rgba(56, 189, 248, 0.3)"
        />
      </svg>
      <svg
        className="absolute bottom-0 w-[200%] h-20 animate-wave-slow opacity-15"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        <path
          d="M0,80 C240,40 480,100 720,60 C960,20 1200,90 1440,50 L1440,120 L0,120 Z"
          fill="rgba(20, 184, 166, 0.3)"
        />
      </svg>
    </div>
  )
}
