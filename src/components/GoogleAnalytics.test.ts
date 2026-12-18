import { describe, expect, it } from 'vitest'
import { isAnalyticsEligiblePath, shouldEnableAnalytics } from './GoogleAnalytics'

describe('Google Analytics route controls', () => {
  it.each(['/', '/products', '/products/clouds', '/products/answerready', '/blog', '/blog/sample-article', '/consulting', '/status', '/terms'])(
    'requires explicit acceptance on %s', (path) => {
      expect(shouldEnableAnalytics(path, 'accepted')).toBe(true)
      for (const choice of [undefined, null, 'declined', 'unavailable'] as const) {
        expect(shouldEnableAnalytics(path, choice)).toBe(false)
      }
    },
  )

  it.each(['/admin', '/admin/growth', '/login', '/login/reset', '/privacy', '/api/auth', '/blog/%40', '/blog/preview/token', '/my-account', '//external.com'])(
    'blocks %s even with consent', (path) => {
      expect(isAnalyticsEligiblePath(path)).toBe(false)
      expect(shouldEnableAnalytics(path, 'accepted')).toBe(false)
    },
  )
})
