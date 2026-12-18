import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Header from './Header'
import Footer from './Footer'
import './PolicyPage.css'

export const websiteOperator = 'MOLD TECHNOLOGY LLC, doing business as Alternate Futures'
export const contact = 'system@alternatefutures.ai'

export function policyMetadata(path: string, title: string, description: string): Metadata {
  const fullTitle = title + ' | Alternate Futures'
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle, description, url: path, type: 'website', siteName: 'Alternate Futures' },
    twitter: { card: 'summary', title: fullTitle, description },
  }
}

type Topic = { id: string, title: string, body: ReactNode }
type PolicyProps = {
  title: string
  introduction: ReactNode
  topics: Topic[]
}

export default function PolicyPage({ title, introduction, topics }: PolicyProps) {
  return (
    <div className="policy-page">
      <Header />
      <main id="main-content" tabIndex={-1}>
        <header className="policy-intro" id="overview">
          <div className="policy-wrap">
            <p className="policy-date">Updated <time dateTime="2026-12-18">December 18, 2026</time></p>
            <h1>{title}</h1>
            {introduction}
          </div>
        </header>
        <div className="policy-wrap policy-layout">
          <nav aria-label="On this page" className="policy-index">
            <h2>On this page</h2>
            <ul>
              {topics.map(({ id, title }) => <li key={id}><a href={'#' + id}>{title}</a></li>)}
            </ul>
          </nav>
          <div className="policy-body">
            {topics.map(({ id, title, body }) => (
              <section id={id} key={id} tabIndex={-1} aria-labelledby={id + '-title'}>
                <h2 id={id + '-title'}>{title}</h2>
                {body}
              </section>
            ))}
            <a href="#overview">Back to top</a>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
