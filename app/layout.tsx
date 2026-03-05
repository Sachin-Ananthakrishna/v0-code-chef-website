import type { Metadata, Viewport } from 'next'
import { Inter, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'

const _inter = Inter({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CODE CHEF - Poseidon's Treasure",
  description: 'Dive deep into logical puzzles, algorithms, and hidden secrets to uncover Poseidon\'s Treasure.',
}

export const viewport: Viewport = {
  themeColor: '#0a1937',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        {children}
        <Toaster theme="dark" position="top-center" />
        <Analytics />
      </body>
    </html>
  )
}
