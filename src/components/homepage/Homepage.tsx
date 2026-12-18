'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import RequestAccessModal from '@/components/RequestAccessModal'
import { PlatformDiagram, StateMap } from './Diagrams'
import Grass from './Grass'
import CallVines from './CallVines'
import HeroSky from './HeroSky'
import { CoreValues, ProblemStory } from './ScrollStories'
import {
  audiences, cloudDescription, cloudsUrl, docsUrl, educationUrl, homepageQuestions, industries, products, trackerUrl,
} from './content'

const navigation = [
  ['Why us', '#why-us'],
  ["Who it's for", '#who-its-for'],
  ['Products', '#products'],
  ['Education', educationUrl],
  ['Blog', '/blog'],
  ['Docs', docsUrl],
]

const capabilities = [
  ['Unified management', 'Deploy websites, applications and AI agent swarms through one interface.'],
  ['Deterministic execution', 'Agents initiate operations. Native code executes them.'],
  ['Lower overhead', 'Direct integrations reduce token consumption and eliminate per-cloud MCP servers.'],
]

const communityStats = [
  ['46', 'US states with at least one active data center ban or moratorium'],
  ['1,021', 'local moratoriums and bans adopted since January 2022'],
  ['2', 'states with statewide permit pauses (New York and Oregon)'],
  ['34%', 'of all local measures are in Ohio, Michigan, Georgia and New Jersey'],
]

const communityNeeds = ['Land', 'Water', 'Power', 'Data ownership', 'Construction resources', 'Economic development goals']

const contacts = [
  ['Email', 'system@alternatefutures.ai', 'mailto:system@alternatefutures.ai'],
  ['Documentation', 'docs.alternatefutures.ai', docsUrl],
  ['CLI on npm', '@alternatefutures/cli', 'https://www.npmjs.com/package/@alternatefutures/cli'],
  ['SDK on npm', '@alternatefutures/sdk', 'https://www.npmjs.com/package/@alternatefutures/sdk'],
  ['GitHub', 'github.com/alternatefutures', 'https://github.com/alternatefutures'],
]

export default function Homepage() {
  const [demoOpen, setDemoOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const page = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-entered', '')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.12 })

    page.current?.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element))

    return () => observer.disconnect()
  }, [])

  function openDemo() {
    setDemoOpen(true)
  }

  return (
    <>
      <div className="v4-page" ref={page}>
        <a className="v4-skip" href="#main-content">Skip to content</a>
        <header className="v4-header">
          <div className="v4-shell v4-header-row">
            <Link className="v4-wordmark v4-header-brand" href="/">
              <img src="/assets/logo.svg" alt="" width="35" height="32" />
              Alternate Futures
            </Link>
            <button className="v4-menu" type="button" aria-controls="v4-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? 'Close' : 'Menu'}
            </button>
            <nav
              id="v4-navigation"
              aria-label="Main navigation"
              data-open={menuOpen}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setMenuOpen(false)
                  page.current?.querySelector<HTMLButtonElement>('.v4-menu')?.focus()
                }
              }}
            >
              {navigation.map(([label, href]) => <Link key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</Link>)}
              <button className="v4-button v4-button-small" type="button" onClick={openDemo}>Book a demo</button>
            </nav>
          </div>
        </header>

        <main id="main-content">
          <section className="v4-hero" aria-labelledby="v4-hero">
            <HeroSky />
            <div className="v4-shell v4-hero-content">
              <p className="v4-label">Decentralized AI infrastructure</p>
              <h1 id="v4-hero">Sovereign. Secure. Sustainable.</h1>
              <p>Deploy agents and models on an affordable infrastructure you can trust—without a hyperscaler scraping your data.</p>
              <div className="v4-actions">
                <a className="v4-button" href={cloudsUrl}>Start building</a>
                <a className="v4-button v4-button-outline" href="#platform">See how it works</a>
              </div>
            </div>
          </section>

          <ProblemStory />

          <section className="v4-statement" aria-labelledby="v4-statement">
            <div className="v4-shell v4-statement-content">
              <h2 id="v4-statement" data-reveal>AI should enable innovation, not stifle it.</h2>
              <p data-reveal>The future of AI shouldn’t belong to a few. We’re building distributed infrastructure so more teams can run AI on their own terms.</p>
              <p data-reveal><strong>Secure, sovereign AI infrastructure is available today.</strong></p>
            </div>
            <Grass />
          </section>

          <CoreValues />

          <section className="v4-section v4-platform" id="platform" aria-labelledby="v4-platform">
            <div className="v4-shell">
              <div className="v4-section-heading" data-reveal>
                <p className="v4-label">The platform</p>
                <h2 id="v4-platform">One control plane for hybrid-cloud AI.</h2>
                <p>{cloudDescription}</p>
              </div>
              <div className="v4-platform-columns">
                <PlatformDiagram />
                <div className="v4-platform-details" data-reveal>
                  <dl>
                    {capabilities.map(([title, body]) => (
                      <div key={title}><dt>{title}</dt><dd>{body}</dd></div>
                    ))}
                  </dl>
                  <a className="v4-button" href={cloudsUrl}>Try out Clouds <span aria-hidden="true">↗</span></a>
                </div>
              </div>
            </div>
          </section>

          <figure className="v4-quote">
            <div className="v4-shell">
              <span className="v4-quote-mark" aria-hidden="true" data-reveal>“</span>
              <blockquote data-reveal>
                <p>At the end of the day, every prompt sends our data to a data-hungry organization, with only a contract to trust.</p>
                <p>There’s gotta be a better way.</p>
              </blockquote>
              <figcaption className="v4-label" data-reveal>Chief Information Security Officer · Enterprise fintech (anonymous)</figcaption>
            </div>
          </figure>

          <section className="v4-section v4-products" id="products" aria-labelledby="v4-products">
            <div className="v4-shell">
              <div className="v4-section-heading" data-reveal>
                <p className="v4-label">Product lineup</p>
                <h2 id="v4-products">The compute you need, without sacrificing your business or community.</h2>
              </div>
              <div className="v4-product-grid">
                {products.map(({ label, title, question, deployment, benefits, href }) => (
                  <article key={title} className="v4-product" data-reveal>
                    <p className="v4-label">{label}</p>
                    <h3>{href ? <Link href={href}>{title}</Link> : title}</h3>
                    <p>{question}</p>
                    <dl>
                      <div><dt className="v4-label">Deployment</dt><dd>{deployment}</dd></div>
                      <div><dt className="v4-label">Benefits</dt><dd>{benefits}</dd></div>
                    </dl>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="v4-section v4-community" id="community-compute" aria-labelledby="v4-community">
            <div className="v4-shell">
              <div className="v4-section-heading" data-reveal>
                <p className="v4-label">Social impact</p>
                <h2 id="v4-community">A demand for <em>civility</em> in tech.</h2>
                <p>People aren’t accepting the one-sided benefits of massive data centers. Real concern for residents, the environment and the cost of living has turned into a nationwide wave of policy. Leaders are responding, and looking for alternatives.</p>
              </div>
              <div className="v4-community-columns">
                <dl className="v4-stats">
                  {communityStats.map(([number, label]) => (
                    <div key={number}><dt>{number}</dt><dd>{label}</dd></div>
                  ))}
                </dl>
                <StateMap />
              </div>
              <div className="v4-community-callout" data-reveal>
                <p className="v4-label">AF Community Compute</p>
                <h3>Sustainable compute for local businesses and users, without sacrificing</h3>
                <ul>{communityNeeds.map((need) => <li key={need}>{need}</li>)}</ul>
                <p>We work alongside municipalities so Community Compute fits local development codes and economic development plans.</p>
              </div>
              <p className="v4-source">Figures as of November 22, 2026, from the <a href={trackerUrl}>Data Center Moratoriums and Bans Tracker</a>.</p>
            </div>
          </section>

          <section className="v4-section v4-audiences" id="who-its-for" aria-labelledby="v4-audiences">
            <div className="v4-shell">
              <div className="v4-section-heading" data-reveal>
                <p className="v4-label">Who it’s for</p>
                <h2 id="v4-audiences">Created for builders and leaders.</h2>
              </div>
              <div className="v4-audience-grid">
                {audiences.map(([title, body]) => (
                  <article key={title} data-reveal><h3>{title}</h3><p>{body}</p></article>
                ))}
              </div>
            </div>
          </section>

          <section className="v4-section v4-call" aria-labelledby="v4-call">
            <CallVines />
            <div className="v4-shell" data-reveal>
              <h2 id="v4-call">Ready to learn more about secure, sustainable, affordable compute?</h2>
              <button className="v4-button v4-button-light" type="button" onClick={openDemo}>Book a call</button>
            </div>
          </section>

          <section className="v4-section v4-industries" aria-labelledby="v4-industries">
            <div className="v4-shell">
              <div className="v4-section-heading" data-reveal>
                <p className="v4-label">Industries</p>
                <h2 id="v4-industries">Trusted where <em>the stakes are real.</em></h2>
              </div>
              <div className="v4-industry-grid">
                {industries.map(([title, body]) => (
                  <article key={title} data-reveal><h3>{title}</h3><p>{body}</p></article>
                ))}
              </div>
            </div>
          </section>
          <section className="v4-section v4-faq" aria-labelledby="v4-faq">
            <div className="v4-shell v4-faq-layout">
              <div>
                <h2 id="v4-faq">Questions about Alternate Clouds</h2>
                <Link href="/products/clouds">Explore Alternate Clouds</Link>
                <a href={docsUrl}>Read the deployment docs</a>
              </div>
              <div>
                {homepageQuestions.map(({ question, answer }, index) => (
                  <details key={question} open={index === 0}>
                    <summary>{question}</summary>
                    <p>{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </main>

        <footer className="v4-footer">
          <div className="v4-shell">
            <div className="v4-footer-main">
              <div>
                <h2>Connect with us</h2>
                <p>Questions, partnerships or a demo. We’d like to hear from you.</p>
              </div>
              <dl>
                {contacts.map(([label, name, href]) => (
                  <div key={label}><dt className="v4-label">{label}</dt><dd><a href={href}>{name}</a></dd></div>
                ))}
              </dl>
            </div>
            <div className="v4-footer-base">
              <Link className="v4-wordmark" href="/">Alternate Futures</Link>
              <div>
                <Link href="/consulting">Consulting</Link>
                <Link href="/privacy">Privacy Policy</Link>
                <Link href="/terms">Terms of Service</Link>
                <small>© 2026 Alternate Futures</small>
              </div>
            </div>
          </div>
        </footer>
      </div>

      <RequestAccessModal isOpen={demoOpen} onClose={() => setDemoOpen(false)} source="get-in-touch" />
    </>
  )
}
