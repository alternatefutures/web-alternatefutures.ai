'use client'

import { useEffect, useState } from 'react'
import type { PublicHealth } from '@/app/status/health/route'

const labels = {
  healthy: 'Healthy',
  degraded: 'Degraded',
  unhealthy: 'Unhealthy',
}

const metrics = [
  ['activeSubscriptions', 'Active Subscriptions'],
  ['totalSubscriptionsCreated', 'Total Created'],
  ['totalSubscriptionsClosed', 'Total Closed'],
  ['totalEventsEmitted', 'Events Emitted'],
] as const

export default function StatusContent() {
  const [health, setHealth] = useState<PublicHealth | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)

  useEffect(() => {
    if (!loading) return
    const controller = new AbortController()

    async function refresh() {
      try {
        const response = await fetch('/status/health', {
          credentials: 'omit',
          signal: controller.signal,
        })
        const data: PublicHealth | null = response.ok ? await response.json() : null
        if (!controller.signal.aborted) {
          setHealth(data)
          setLastUpdated(data ? new Date() : null)
        }
      } catch {
        if (!controller.signal.aborted) setHealth(null)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void refresh()
    return () => controller.abort()
  }, [loading])

  useEffect(() => {
    if (!autoRefresh || loading) return
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') setLoading(true)
    }, 30000)
    return () => window.clearInterval(interval)
  }, [autoRefresh, loading])

  return (
    <>
      <div className="status-controls">
        <label>
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={event => setAutoRefresh(event.target.checked)}
          />
          Refresh every 30 seconds
        </label>
        <button
          type="button"
          className="status-refresh"
          onClick={() => setLoading(true)}
          aria-disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh now'}
        </button>
      </div>

      <div className={health ? 'status-overview' : undefined}>
        <p role="status" className={health ? `status-badge status-${health.status}` : loading ? 'status-loading' : 'status-error'}>
          {health ? labels[health.status] : loading ? 'Loading status…' : 'Service status is temporarily unavailable. Please try again later.'}
        </p>
        {health && lastUpdated && (
          <p className="last-updated">
            Last updated <time dateTime={lastUpdated.toISOString()}>{lastUpdated.toLocaleTimeString()}</time>
          </p>
        )}
      </div>

      {health && (
        <section className="metrics-section" aria-labelledby="metrics-title">
          <h2 className="section-title" id="metrics-title">Subscription Metrics</h2>
          <dl className="metrics-grid">
            {metrics.map(([key, label]) => (
              <div key={key} className="metric-card">
                <dt className="metric-label">{label}</dt>
                <dd className="metric-value">{health.metrics[key]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  )
}
