export interface PublicHealth {
  status: 'healthy' | 'degraded' | 'unhealthy'
  metrics: {
    activeSubscriptions: number
    totalSubscriptionsCreated: number
    totalSubscriptionsClosed: number
    totalEventsEmitted: number
  }
}

const query = `
  query PublicHealth {
    subscriptionHealth {
      status
      metrics {
        activeSubscriptions
        totalSubscriptionsCreated
        totalSubscriptionsClosed
        totalEventsEmitted
      }
    }
  }
`

function unavailable() {
  return Response.json({ status: 'unavailable' }, { status: 503 })
}

// Use only the configured endpoint and a fixed query. Never forward visitor
// credentials, request parameters, or internal diagnostics.
export async function GET() {
  const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || process.env.NEXT_PUBLIC_API_URL
  if (!endpoint) return unavailable()

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
      body: JSON.stringify({ query }),
    })
    if (!response.ok) return unavailable()

    const result = await response.json()
    const health = result.data?.subscriptionHealth
    if (result.errors?.length || !health?.metrics) return unavailable()

    const { status, metrics } = health
    if (!['healthy', 'degraded', 'unhealthy'].includes(status)) return unavailable()
    const counts = {
      activeSubscriptions: metrics.activeSubscriptions,
      totalSubscriptionsCreated: metrics.totalSubscriptionsCreated,
      totalSubscriptionsClosed: metrics.totalSubscriptionsClosed,
      totalEventsEmitted: metrics.totalEventsEmitted,
    }
    if (!Object.values(counts).every(value => Number.isSafeInteger(value) && value >= 0)) {
      return unavailable()
    }

    return Response.json({ status, metrics: counts } satisfies PublicHealth, {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=15' },
    })
  } catch {
    return unavailable()
  }
}
