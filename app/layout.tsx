import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Discord Soundboard',
  description: 'A soundboard app with queue management',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
