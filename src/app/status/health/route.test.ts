import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

const endpoint = 'https://api.example.org/graphql'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('public service health', () => {
  it('only requests and returns the public summary', async () => {
    vi.stubEnv('NEXT_PUBLIC_GRAPHQL_URL', endpoint)
    const metrics = {
      activeSubscriptions: 1, totalSubscriptionsCreated: 4, totalSubscriptionsClosed: 3, totalEventsEmitted: 22,
    }
    const request = vi.fn().mockResolvedValue(Response.json({
      data: { subscriptionHealth: {
        status: 'healthy', alerts: ['internal alert'], metrics: { ...metrics, errors: ['private detail'] },
      } },
    }))
    vi.stubGlobal('fetch', request)

    const result = await GET()
    expect(request).toHaveBeenCalledWith(endpoint, expect.objectContaining({
      method: 'POST', credentials: 'omit', redirect: 'error',
    }))
    expect(request.mock.calls[0][1].body).not.toMatch(/alerts|errors|deploymentId/)
    expect(await result.json()).toEqual({ status: 'healthy', metrics })
  })

  it('does not contact a fallback host if no service is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_GRAPHQL_URL', '')
    vi.stubEnv('NEXT_PUBLIC_API_URL', '')
    const request = vi.fn()
    vi.stubGlobal('fetch', request)
    expect((await GET()).status).toBe(503)
    expect(request).not.toHaveBeenCalled()
  })

  it('does not forward upstream error messages', async () => {
    vi.stubEnv('NEXT_PUBLIC_GRAPHQL_URL', endpoint)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ errors: [{ message: 'internal detail' }] })))
    const result = await GET()
    expect(result.status).toBe(503)
    expect(await result.json()).toEqual({ status: 'unavailable' })
  })
})
