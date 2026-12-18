import type { Metadata } from 'next'
import { BlogHeader, SiteFooter } from '@/components/homepage/SiteNavigation'
import '../homepage.css'
import './blog.css'

export const metadata: Metadata = {
  title: 'AF Blog',
  description: 'News, updates and how-tos from Alternate Futures.',
  alternates: { types: { 'application/rss+xml': '/blog/rss.xml' } },
}

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="af-blog">
      <BlogHeader />
      <main id="main-content" tabIndex={-1}>{children}</main>
      <div className="v4-page"><SiteFooter /></div>
    </div>
  )
}
