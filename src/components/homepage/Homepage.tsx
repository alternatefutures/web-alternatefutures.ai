'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import RequestAccessModal from '@/components/RequestAccessModal'
import { PlatformDiagram, StateMap } from './Diagrams'
import Grass from './Grass'
import CallVines from './CallVines'
import Sky from './Sky'
import { SiteFooter, SiteHeader } from './SiteNavigation'
import { CoreValues, ProblemStory } from './ScrollStories'
import {
  audiences, cloudsUrl, industries, products, trackerUrl,
} from './content'

const capabilities = [
  ['Unified management', 'Deploy websites, applications and AI agent swarms through one interface.'],
  ['Deterministic execution', 'Agents initiate operations. Native code executes them. No trial-and-error required.'],
  ['Lower overhead', 'Direct integrations reduce token consumption and eliminate per-cloud MCP servers.'],
]

const communityStats = [
  ['46', 'US states with at least one active data center ban or moratorium'],
  ['1,021', 'local moratoriums and bans adopted since January 2022'],
  ['2', 'states with statewide permit pauses (New York and Oregon)'],
  ['34%', 'of all local measures are in Ohio, Michigan, Georgia and New Jersey'],
]

const communityNeeds = ['Land', 'Water', 'Power', 'Data ownership', 'Construction resources', 'Economic development goals']

export default function Homepage() {
  const [demoOpen, setDemoOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (paused || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        if (entry.target.contains(document.activeElement)) continue
        entry.target.setAttribute('data-entered', '')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.12 })

    page.current?.querySelectorAll('[data-reveal]:not([data-entered])').forEach((element) => observer.observe(element))

    return () => observer.disconnect()
  }, [paused])

  return (
    <>
      <div className="v4-page" ref={page} data-motion-paused={paused || undefined}>
        <SiteHeader onDemo={() => setDemoOpen(true)} />

        <main id="main-content" tabIndex={-1}>
          <section className="v4-hero" aria-labelledby="v4-hero">
            <Sky scene="hero" paused={paused} />
            <button className="v4-motion" type="button" onClick={() => setPaused(!paused)}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                <path d={paused ? 'M3 1 13 7 3 13Z' : 'M2 1h3v12H2zM9 1h3v12H9z'} />
              </svg>
              {paused ? 'Resume animations' : 'Pause animations'}
            </button>
            <div className="v4-shell v4-hero-content">
              <p className="v4-label">Hybrid-cloud AI infrastructure</p>
              <h1 id="v4-hero">Sovereign. Secure. Sustainable.</h1>
              <p>Deploy agents and models on an affordable infrastructure you can trust—without a hyperscaler scraping your data.</p>
              <div className="v4-actions">
                <a className="v4-button" href={cloudsUrl}>Start building</a>
                <a className="v4-button v4-button-outline" href="#platform">See how it works</a>
              </div>
            </div>
          </section>

          <ProblemStory paused={paused} />

          <section className="v4-statement" aria-labelledby="v4-statement">
            <Sky scene="meadow" paused={paused} />
            <div className="v4-shell v4-statement-content">
              <h2 id="v4-statement" data-reveal>AI should enable innovation, not stifle it.</h2>
              <p data-reveal>The future of AI shouldn’t belong to a few. We’re building distributed infrastructure so more teams can run AI on their own terms.</p>
              <p data-reveal><strong>Secure, sovereign AI infrastructure is available today.</strong></p>
            </div>
            <Grass paused={paused} />
          </section>

          <CoreValues paused={paused} />

          <section className="v4-section v4-platform" id="platform" tabIndex={-1} aria-labelledby="v4-platform">
            <div className="v4-shell">
              <div className="v4-section-heading" data-reveal>
                <p className="v4-label">The platform</p>
                <h2 id="v4-platform">One control plane for hybrid-cloud AI.</h2>
                <p>Clouds deploys websites, apps and AI agent swarms across every kind of capacity, from one CLI and API.</p>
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

          <section className="v4-section v4-products" id="products" tabIndex={-1} aria-labelledby="v4-products">
            <div className="v4-shell">
              <div className="v4-section-heading" data-reveal>
                <p className="v4-label">Product lineup</p>
                <h2 id="v4-products">The compute you need, without sacrificing your business or community.</h2>
              </div>
              <div className="v4-product-grid">
                {products.map(({ label, title, question, deployment, emphasizeDeployment, benefits, href }) => (
                  <article key={title} className="v4-product" data-reveal>
                    <p className="v4-label">{label}</p>
                    <h3>{href ? <Link href={href}>{title}</Link> : title}</h3>
                    <p>{question}</p>
                    <dl>
                      <div>
                        <dt className="v4-label">Deployment</dt>
                        <dd>{emphasizeDeployment ? <strong>{deployment}</strong> : deployment}</dd>
                      </div>
                      <div>
                        <dt className="v4-label">Benefits</dt>
                        <dd>
                          {benefits.map((part) => typeof part === 'string'
                            ? part
                            : <strong key={part.emphasis}>{part.emphasis}</strong>)}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="v4-section v4-community" id="community-compute" tabIndex={-1} aria-labelledby="v4-community">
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

          <section className="v4-section v4-audiences" id="who-its-for" tabIndex={-1} aria-labelledby="v4-audiences">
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
            <CallVines paused={paused} />
            <div className="v4-shell" data-reveal>
              <h2 id="v4-call">Ready to learn more about secure, sustainable, affordable compute?</h2>
              <button className="v4-button v4-button-light" type="button" aria-haspopup="dialog" onClick={() => setDemoOpen(true)}>Book a call</button>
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
        </main>

        <SiteFooter />
      </div>

      <RequestAccessModal isOpen={demoOpen} onClose={() => setDemoOpen(false)} source="get-in-touch" />
    </>
  )
}
