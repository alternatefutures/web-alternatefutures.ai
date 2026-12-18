// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import StatusContent from '../../components/StatusContent'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('lets readers pause updates, manually retry, and resume without exposing failure details', async () => {
  vi.useFakeTimers()
  const fetchStatus = vi.fn()
    .mockRejectedValueOnce(new Error('internal detail'))
    .mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'healthy',
        metrics: {
          activeSubscriptions: 1, totalSubscriptionsCreated: 2, totalSubscriptionsClosed: 1, totalEventsEmitted: 6,
        },
      }),
    })
  vi.stubGlobal('fetch', fetchStatus)
  await act(async () => { render(<StatusContent />) })
  expect(fetchStatus).toHaveBeenCalledWith('/status/health', expect.objectContaining({ credentials: 'omit' }))
  expect(screen.getByRole('status').textContent).toContain('temporarily unavailable')
  expect(screen.queryByText(/internal detail/)).toBeNull()

  const toggle = screen.getByRole('checkbox', { name: 'Refresh every 30 seconds' })
  fireEvent.click(toggle)
  await act(async () => { await vi.advanceTimersByTimeAsync(60000) })
  expect(fetchStatus).toHaveBeenCalledTimes(1)
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Refresh now' })) })
  expect(screen.getByRole('status').textContent).toBe('Healthy')
  expect(fetchStatus).toHaveBeenCalledTimes(2)

  fireEvent.click(toggle)
  await act(async () => { await vi.advanceTimersByTimeAsync(30000) })
  expect(fetchStatus).toHaveBeenCalledTimes(3)
})
