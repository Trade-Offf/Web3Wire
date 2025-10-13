import './globals.css'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Web3Wire Manager' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="stylesheet" href="/manager/styles.css" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Web3Wire Manager</title>
      </head>
      <body>
        <header className="filters">
          <div className="filter-group" style={{justifyContent:'space-between'}}>
            <nav style={{display:'flex',gap:'14px'}}>
              <Link href="/" className="btn btn-ghost">Sources</Link>
              <Link href="/tags" className="btn btn-ghost">Tags</Link>
              <Link href="/cleanup" className="btn btn-ghost">Cleanup</Link>
              <Link href="/tags/rules" className="btn btn-ghost">Tag Rules</Link>
            </nav>
            <a href="/docs" className="btn" target="_blank">API Docs</a>
          </div>
        </header>
        {children}
      </body>
    </html>
  )
}
