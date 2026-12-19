'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { newsletterDescription, newsletterVersion } from '../api/newsletter/consent'
import { isValidEmail, limits } from '../api/request-access/form'
import { publicationName } from './publication'
import './newsletter.css'

type Status = 'idle' | 'invalid' | 'sending' | 'requested' | 'unavailable'

export default function Newsletter() {
  const [status, setStatus] = useState<Status>('idle')
  const input = useRef<HTMLInputElement>(null)
  const confirmation = useRef<HTMLParagraphElement>(null)
  const sending = status === 'sending'

  useEffect(() => {
    if (status === 'requested') confirmation.current?.focus()
  }, [status])

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const email = input.current?.value.trim() ?? ''
    if (!isValidEmail(email)) {
      setStatus('invalid')
      input.current?.focus()
      return
    }
    setStatus('sending')
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        body: JSON.stringify({ email, subscribe: true, version: newsletterVersion }),
      })
      const accepted = response.ok && (await response.json()).confirmationRequested === true
      setStatus(accepted ? 'requested' : 'unavailable')
    } catch {
      setStatus('unavailable')
    }
  }

  return (
    <section className="af-newsletter" id="subscribe" aria-labelledby="newsletter-title" tabIndex={-1}>
      <div className="af-blog-inner af-newsletter-inner">
        <div className="af-newsletter-copy">
          <h2 id="newsletter-title">Subscribe to <em>{publicationName}</em></h2>
          <p id="newsletter-description">{newsletterDescription}</p>
        </div>
        <div className="af-newsletter-panel">
          {status === 'requested' ? (
            <p ref={confirmation} role="status" tabIndex={-1}>
              Check your inbox. Reply “Subscribe” to confirm your subscription to {publicationName}.
            </p>
          ) : (
            <form onSubmit={subscribe} method="post" action="/api/newsletter" noValidate>
              <div className="af-newsletter-row">
                <label className="af-newsletter-field">
                  <span>Email address</span>
                  <input
                    ref={input}
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={limits.email}
                    placeholder="you@company.com"
                    required
                    readOnly={sending}
                    aria-invalid={status === 'invalid' || undefined}
                    aria-describedby={status === 'invalid'
                      ? 'newsletter-error newsletter-description newsletter-note'
                      : 'newsletter-description newsletter-note'}
                    onChange={() => { if (!sending) setStatus('idle') }}
                  />
                </label>
                <button type="submit" aria-disabled={sending} aria-live="polite">
                  {sending ? 'Sending…' : 'Subscribe'}
                </button>
              </div>
              <p className="af-newsletter-note" id="newsletter-note">
                Reply to confirm. Unsubscribe anytime.{' '}
                <a href="/privacy#marketing">Privacy policy</a>
              </p>
              {status === 'invalid' && (
                <p role="alert" id="newsletter-error">Enter a valid email address, such as jane@example.com.</p>
              )}
              {status === 'unavailable' && (
                <p role="alert">We couldn’t confirm delivery. Try again later or{' '}
                  <a href="/blog/rss.xml">follow by RSS</a>.
                </p>
              )}
              <noscript>For updates without JavaScript, <a href="/blog/rss.xml">follow by RSS</a>.</noscript>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
