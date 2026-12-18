'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

export const ANALYTICS_CONSENT_KEY = 'af-analytics-consent-v3'
export const ANALYTICS_CONSENT_EVENT = 'af:analytics-consent'
export const ANALYTICS_CONSENT_VERSION = '2026-12-18'

const MEASUREMENT_ID = 'G-2PDRFVML9M'
const CONSENT_MAX_AGE_SECONDS = 180 * 24 * 60 * 60
const PUBLIC_PAGES = new Set([
  '/', '/blog', '/consulting', '/products', '/products/answerready', '/products/clouds', '/status', '/terms',
])

export type ConsentChoice = 'accepted' | 'declined'
type ConsentStatus = ConsentChoice | 'unavailable' | null | undefined

declare global {
  interface Window {
    dataLayer: Array<ArrayLike<unknown>>
    gtag?: (...args: unknown[]) => void
  }
}

export function isAnalyticsEligiblePath(pathname: string) {
  return PUBLIC_PAGES.has(pathname) || /^\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(pathname)
}

export function shouldEnableAnalytics(pathname: string, consent: ConsentStatus) {
  return isAnalyticsEligiblePath(pathname) && consent === 'accepted'
}

function cookieNames() {
  try {
    return document.cookie.split(/;\s*/).map((cookie) => cookie.split('=')[0])
  } catch {
    return []
  }
}

function setCookie(name: string, value: string, seconds: number, domain = '') {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  try {
    document.cookie = `${name}=${value}; Path=/; Max-Age=${seconds}; SameSite=Lax${secure}${domain}`
  } catch {
    // A locked-down browser may block cookie reads and writes.
  }
}

// Keep one expiring preference. Never fall back to an undated or superseded grant.
function readReceipt() {
  try {
    const key = `${ANALYTICS_CONSENT_KEY}=`
    const matches = document.cookie.split(/;\s*/).filter((cookie) => cookie.startsWith(key))
    if (matches.length !== 1) return null
    const [version, timestamp, choice, extra] = matches[0].slice(key.length).split('.')
    if (version !== ANALYTICS_CONSENT_VERSION || !/^\d{13}$/.test(timestamp) || extra !== undefined) return null
    if (choice !== 'accepted' && choice !== 'declined') return null
    const age = Date.now() - Number(timestamp)
    const remaining = CONSENT_MAX_AGE_SECONDS * 1000 - age
    if (age < 0 || remaining <= 0) return null
    return { choice, remaining } as const
  } catch {
    return null
  }
}

export function readAnalyticsConsent(): ConsentChoice | null {
  return readReceipt()?.choice ?? null
}

function retireLegacyPreferences() {
  for (const key of ['af-analytics-consent-v1', 'af-analytics-consent-v2']) {
    if (cookieNames().includes(key)) setCookie(key, '', 0)
    try {
      window.localStorage.removeItem(key)
    } catch {
      // Unavailable legacy storage is never consulted for consent.
    }
  }
}

export function clearGoogleAnalyticsCookies() {
  const host = window.location.hostname
  for (const name of cookieNames()) {
    if (name !== '_ga' && !name.startsWith('_ga_')) continue
    setCookie(name, '', 0)
    if (host.endsWith('.alternatefutures.ai')) {
      setCookie(name, '', 0, '; Domain=alternatefutures.ai')
    }
  }
}

function setAnalyticsDisabled(disabled: boolean) {
  const analyticsWindow = window as unknown as Record<string, unknown>
  analyticsWindow[`ga-disable-${MEASUREMENT_ID}`] = disabled
}

function unloadAnalytics() {
  // Block hits and writes synchronously, including during unload. Sending a consent
  // update to a running tag could itself generate an unwanted cookieless ping.
  setAnalyticsDisabled(true)
  const script = document.querySelector<HTMLScriptElement>(`script[data-af-analytics="${MEASUREMENT_ID}"]`)
  if (script) {
    script.onload = null
    script.remove()
    if (script.dataset.loaded) {
      window.gtag = undefined
      if (window.dataLayer) window.dataLayer.length = 0
      // The request form opens the privacy notice in a separate tab. Stop
      // tracking immediately without discarding a message being composed here.
      const dialog = document.querySelector('dialog[open]')
      if (dialog) dialog.addEventListener('close', () => window.location.reload(), { once: true })
      else window.location.reload()
    }
  }
}

function stopAnalytics() {
  setAnalyticsDisabled(true)
  clearGoogleAnalyticsCookies()
  unloadAnalytics()
}

function preferenceChannel() {
  try {
    return new window.BroadcastChannel(ANALYTICS_CONSENT_EVENT)
  } catch {
    // Focus, visibility and page restoration still synchronize restricted tabs.
    return null
  }
}

let preferenceUnavailable = false

export function saveAnalyticsConsent(choice: ConsentChoice) {
  if (choice === 'declined') setAnalyticsDisabled(true)
  const value = `${ANALYTICS_CONSENT_VERSION}.${Date.now()}.${choice}`
  setCookie(ANALYTICS_CONSENT_KEY, value, CONSENT_MAX_AGE_SECONDS)
  preferenceUnavailable = readAnalyticsConsent() !== choice
  if (preferenceUnavailable) setCookie(ANALYTICS_CONSENT_KEY, '', 0)
  if (choice === 'declined' || preferenceUnavailable) stopAnalytics()
  window.dispatchEvent(new Event(ANALYTICS_CONSENT_EVENT))
  const channel = preferenceChannel()
  channel?.postMessage('refresh')
  channel?.close()
}

export function useAnalyticsConsent() {
  const [choice, setChoice] = useState<ConsentStatus>(undefined)

  useEffect(() => {
    let timer: number
    const refresh = () => {
      window.clearTimeout(timer)
      const receipt = readReceipt()
      if (preferenceUnavailable || receipt?.choice !== 'accepted') stopAnalytics()
      setChoice(preferenceUnavailable ? 'unavailable' : receipt?.choice ?? null)
      // Browsers clamp timeouts longer than about 24.8 days.
      if (receipt) timer = window.setTimeout(refresh, Math.min(receipt.remaining, 2_147_483_647))
    }
    const channel = preferenceChannel()
    if (channel) channel.onmessage = refresh
    refresh()
    window.addEventListener(ANALYTICS_CONSENT_EVENT, refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(timer)
      channel?.close()
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return choice
}

function trackPage(pathname: string) {
  const receipt = readReceipt()
  if (preferenceUnavailable || receipt?.choice !== 'accepted' || window.location.pathname !== pathname) return
  setAnalyticsDisabled(false)
  const page = { page_location: window.location.origin + pathname, page_path: pathname, page_referrer: '' }
  if (!window.gtag) {
    window.dataLayer = window.dataLayer || []
    // gtag.js expects the command queue to contain arguments objects.
    window.gtag = function () { window.dataLayer.push(arguments) }
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    })
    window.gtag('js', new Date())
    window.gtag('config', MEASUREMENT_ID, {
      ...page,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: window.location.hostname,
      cookie_expires: Math.max(1, Math.floor(receipt.remaining / 1000)),
      cookie_update: false,
    })
  }
  window.gtag('event', 'page_view', page)
}

export default function GoogleAnalytics() {
  const route = usePathname()
  const params = useSearchParams()
  // Do not let the analytics library infer searches from the page address.
  const pathname = route === '/blog' && params.size ? '' : route
  const choice = useAnalyticsConsent()
  const banner = useRef<HTMLElement>(null)
  const showBanner = isAnalyticsEligiblePath(pathname) && choice === null

  useEffect(retireLegacyPreferences, [])

  useEffect(() => {
    setAnalyticsDisabled(true)
    if (!isAnalyticsEligiblePath(pathname)) {
      // Client-side navigation must not carry a running tag into a private page.
      unloadAnalytics()
      return
    }
    if (!shouldEnableAnalytics(pathname, choice) || window.location.pathname !== pathname ||
      readAnalyticsConsent() !== 'accepted') return

    if (window.gtag) {
      trackPage(pathname)
    } else {
      const script = document.createElement('script')
      script.async = true
      script.referrerPolicy = 'no-referrer'
      script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
      script.dataset.afAnalytics = MEASUREMENT_ID
      script.onerror = () => script.remove()
      script.onload = () => {
        script.dataset.loaded = 'true'
        trackPage(pathname)
      }
      document.head.appendChild(script)
      return () => {
        setAnalyticsDisabled(true)
        script.onload = null
        if (!script.dataset.loaded) script.remove()
      }
    }
    return () => setAnalyticsDisabled(true)
  }, [pathname, choice])

  useEffect(() => {
    if (!showBanner) return
    const avoidFocus = (event: FocusEvent) => {
      const panel = banner.current
      if (!panel || !(event.target instanceof HTMLElement) || panel.contains(event.target)) return
      const target = event.target.getBoundingClientRect()
      const box = panel.getBoundingClientRect()
      if (target.bottom > box.top && target.top < box.bottom) panel.toggleAttribute('data-at-top')
    }
    document.addEventListener('focusin', avoidFocus)
    return () => document.removeEventListener('focusin', avoidFocus)
  }, [showBanner])

  if (!showBanner) return null
  return (
    <aside ref={banner} className="analytics-consent" aria-labelledby="analytics-consent-title">
      <div className="analytics-consent__copy">
        <h2 id="analytics-consent-title">Optional analytics</h2>
        <p>
          Use Google Analytics cookies to measure page visits? Analytics stays off until you accept.
        </p>
        <a href="/privacy#privacy-choices">Privacy and cookie settings</a>
      </div>
      <div className="analytics-consent__actions">
        <button type="button" onClick={() => saveAnalyticsConsent('accepted')}>Accept analytics</button>
        <button type="button" onClick={() => saveAnalyticsConsent('declined')}>Decline analytics</button>
      </div>
    </aside>
  )
}
