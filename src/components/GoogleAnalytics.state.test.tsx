// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const navigation = vi.hoisted(() => ({ pathname: '/' }))
vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname, useSearchParams: () => new URLSearchParams(window.location.search) }))

import AnalyticsPrivacyControls from './AnalyticsPrivacyControls'
import GoogleAnalytics, {
  ANALYTICS_CONSENT_EVENT,
  ANALYTICS_CONSENT_KEY,
  ANALYTICS_CONSENT_VERSION,
  readAnalyticsConsent,
  saveAnalyticsConsent,
} from './GoogleAnalytics'

const maxAge = 180 * 24 * 60 * 60 * 1000
const tag = () => document.querySelector<HTMLScriptElement>('script[data-af-analytics]')
const disabled = () => Reflect.get(window, 'ga-disable-G-2PDRFVML9M')
const calls = () => (window.dataLayer ?? []).map((call) => Array.from(call))
const pageViews = () => calls().filter((args) => args[0] === 'event' && args[1] === 'page_view')
const goTo = (url: string) => {
  window.history.replaceState({}, '', url)
  navigation.pathname = window.location.pathname
}
const setReceipt = (value: string) => { document.cookie = `${ANALYTICS_CONSENT_KEY}=${value}; Path=/` }

beforeEach(() => {
  goTo('/')
  const legacy = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    get length() { return legacy.size },
    removeItem: (key: string) => legacy.delete(key),
    setItem: (key: string, value: string) => legacy.set(key, value),
    getItem: (key: string) => legacy.get(key) ?? null,
  })
  window.dataLayer = []
  window.gtag = undefined
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  tag()?.remove()
  vi.unstubAllGlobals()
  for (const cookie of document.cookie.split('; ')) {
    document.cookie = `${cookie.split('=')[0]}=; Path=/; Max-Age=0`
  }
})

describe('Analytics choices', () => {
  it('keeps free-text blog searches private even with an existing opt-in', () => {
    saveAnalyticsConsent('accepted')
    goTo('/blog?q=private+notes')
    render(<GoogleAnalytics />)
    expect(tag()).toBeNull()
    expect(calls()).toEqual([])
  })

  it('never calls Google for a new visitor, a fabricated event or a refusal', () => {
    const old = 'af-analytics-consent-v2'
    window.localStorage.setItem(old, 'accepted')
    document.cookie = `${old}=accepted; Path=/`
    document.cookie = '_ga=old; Path=/'
    document.cookie = '_ga_TEST=old; Path=/'
    render(<GoogleAnalytics />)
    expect(window.localStorage.getItem(old)).toBeNull()
    expect(document.cookie).toBe('')
    const panel = screen.getByRole('complementary', { name: 'Optional analytics' })
    expect(panel.querySelector('a')?.getAttribute('href')).toBe('/privacy#privacy-choices')
    expect(screen.getByRole('button', { name: 'Accept analytics' })).toBeTruthy()
    act(() => window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_EVENT, { detail: 'accepted' })))
    expect(tag()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Decline analytics' }))
    expect(readAnalyticsConsent()).toBe('declined')
    expect(screen.queryByRole('complementary')).toBeNull()
    expect(disabled()).toBe(true)
    expect(window.gtag).toBeUndefined()
    expect(calls()).toEqual([])
    expect(tag()).toBeNull()
  })

  it('rejects undated, malformed, future, stale and superseded consent', () => {
    const now = Date.now()
    for (const value of [
      'accepted',
      `old.${now}.accepted`,
      `${ANALYTICS_CONSENT_VERSION}.invalid.accepted`,
      `${ANALYTICS_CONSENT_VERSION}.${now + 60000}.accepted`,
      `${ANALYTICS_CONSENT_VERSION}.${now - maxAge}.accepted`,
      `${ANALYTICS_CONSENT_VERSION}.${now}.accepted.extra`,
    ]) {
      setReceipt(value)
      expect(readAnalyticsConsent()).toBeNull()
    }
  })

  it('expires a live choice after 180 days without renewing it on focus', () => {
    vi.useFakeTimers()
    saveAnalyticsConsent('accepted')
    const initial = document.cookie
    render(<GoogleAnalytics />)
    expect(tag()).not.toBeNull()
    act(() => vi.advanceTimersByTime(maxAge - 1))
    act(() => window.dispatchEvent(new Event('focus')))
    expect(document.cookie).toEqual(initial)
    expect(readAnalyticsConsent()).toBe('accepted')
    act(() => vi.advanceTimersByTime(1))
    expect(readAnalyticsConsent()).toBeNull()
    expect(screen.getByRole('complementary')).toBeTruthy()
    expect(disabled()).toBe(true)
    expect(tag()).toBeNull()
  })

  it('lets users accept and withdraw from the privacy page without contacting Google', () => {
    goTo('/privacy#privacy-choices')
    render(<><GoogleAnalytics /><AnalyticsPrivacyControls /></>)
    expect(screen.queryByRole('complementary')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Accept analytics' }))
    expect(screen.getByRole('status').textContent).toContain('is on')
    expect(tag()).toBeNull()
    document.cookie = '_ga=test-client; Path=/'
    document.cookie = '_ga_TEST=test-session; Path=/'
    document.cookie = 'unrelated=keep; Path=/'
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw consent' }))
    expect(screen.getByRole('status').textContent).toContain('is off')
    expect(readAnalyticsConsent()).toBe('declined')
    expect(document.cookie).not.toContain('_ga')
    expect(document.cookie).toContain('unrelated=keep')
    expect(window.localStorage.length).toBe(0)
    expect(calls()).toEqual([])
  })

  it('sanitizes the public page and suppresses automatic page views and advertising', () => {
    goTo('/products?email=secret&utm_source=secret&code=secret#secret')
    setReceipt(`${ANALYTICS_CONSENT_VERSION}.${Date.now() - maxAge / 2}.accepted`)
    const view = render(<GoogleAnalytics />)
    expect(tag()?.referrerPolicy).toBe('no-referrer')
    fireEvent.load(tag()!)
    expect(disabled()).toBe(false)
    expect(calls()[0]).toEqual(['consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    }])
    expect(calls()[2][2]).toMatchObject({
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_update: false, send_page_view: false, page_referrer: '',
    })
    expect((calls()[2][2] as { cookie_expires: number }).cookie_expires).toBeLessThanOrEqual(maxAge / 2000)
    expect(JSON.stringify(calls())).not.toContain('secret')
    expect(pageViews()[0][2]).toEqual({ page_path: '/products', page_location: window.location.origin + '/products', page_referrer: '' })
    goTo('/consulting')
    view.rerender(<GoogleAnalytics />)
    expect(disabled()).toBe(false)
    expect(pageViews()).toHaveLength(2)
    goTo('/admin')
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    view.rerender(<GoogleAnalytics />)
    expect(disabled()).toBe(true)
    expect(reload).toHaveBeenCalledOnce()
    expect(tag()).toBeNull()
    expect(calls()).toEqual([])
  })

  it('disables an already loaded tag before reloading on withdrawal, with no new events', () => {
    saveAnalyticsConsent('accepted')
    render(<GoogleAnalytics />)
    fireEvent.load(tag()!)
    const gtag = vi.spyOn(window, 'gtag')
    document.cookie = '_ga=client; Path=/'
    document.cookie = '_ga_TEST=session; Path=/'
    const reload = vi.fn(() => {
      expect(disabled()).toBe(true)
      expect(tag()).toBeNull()
      expect(document.cookie).not.toContain('_ga')
    })
    vi.stubGlobal('location', { ...window.location, reload })
    act(() => saveAnalyticsConsent('declined'))
    expect(reload).toHaveBeenCalledOnce()
    expect(gtag).not.toHaveBeenCalled()
    expect(calls()).toEqual([])
    expect(readAnalyticsConsent()).toBe('declined')
  })

  it('preserves an open request when consent is withdrawn in another tab', () => {
    saveAnalyticsConsent('accepted')
    render(<><GoogleAnalytics /><dialog open><textarea defaultValue="Draft" /></dialog></>)
    fireEvent.load(tag()!)
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    setReceipt(`${ANALYTICS_CONSENT_VERSION}.${Date.now()}.declined`)
    act(() => window.dispatchEvent(new Event('focus')))
    expect(disabled()).toBe(true)
    expect(tag()).toBeNull()
    expect(reload).not.toHaveBeenCalled()
    expect(screen.getByDisplayValue('Draft')).toBeTruthy()
    fireEvent(screen.getByRole('dialog'), new Event('close'))
    expect(reload).toHaveBeenCalledOnce()
  })

  it('removes failed and pending scripts and ignores late loads on refusal or private navigation', () => {
    saveAnalyticsConsent('accepted')
    const view = render(<GoogleAnalytics />)
    const failed = tag()!
    fireEvent.error(failed)
    expect(tag()).toBeNull()
    goTo('/products')
    view.rerender(<GoogleAnalytics />)
    const pending = tag()!
    expect(pending).not.toBe(failed)
    goTo('/login')
    view.rerender(<GoogleAnalytics />)
    expect(tag()).toBeNull()
    fireEvent.load(pending)
    expect(calls()).toEqual([])
    goTo('/consulting')
    view.rerender(<GoogleAnalytics />)
    const retry = tag()!
    act(() => saveAnalyticsConsent('declined'))
    fireEvent.load(retry)
    expect(disabled()).toBe(true)
    expect(tag()).toBeNull()
    expect(calls()).toEqual([])
  })

  it('rechecks consent when another tab changes it and this tab resumes', () => {
    saveAnalyticsConsent('accepted')
    render(<GoogleAnalytics />)
    expect(tag()).not.toBeNull()
    setReceipt(`${ANALYTICS_CONSENT_VERSION}.${Date.now()}.declined`)
    act(() => window.dispatchEvent(new Event('pageshow')))
    expect(tag()).toBeNull()
    expect(disabled()).toBe(true)
    expect(calls()).toEqual([])
  })

  it('fails closed when the browser cannot persist a preference', () => {
    const getter = vi.spyOn(Document.prototype, 'cookie', 'get').mockImplementation(() => { throw new Error('blocked') })
    const setter = vi.spyOn(Document.prototype, 'cookie', 'set').mockImplementation(() => { throw new Error('blocked') })
    render(<><GoogleAnalytics /><AnalyticsPrivacyControls /></>)
    act(() => saveAnalyticsConsent('accepted'))
    expect(disabled()).toBe(true)
    expect(tag()).toBeNull()
    expect(screen.getByRole('status').textContent).toContain('could not save')
    getter.mockRestore()
    setter.mockRestore()
    act(() => saveAnalyticsConsent('declined'))
  })
})
