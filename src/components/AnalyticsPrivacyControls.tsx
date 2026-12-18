'use client'

import { saveAnalyticsConsent, useAnalyticsConsent } from './GoogleAnalytics'

export default function AnalyticsPrivacyControls() {
  const choice = useAnalyticsConsent()

  return (
    <div className="privacy-controls" role="group" aria-label="Google Analytics settings">
      <p role="status" aria-atomic="true">
        {choice === undefined ? 'Checking your analytics choice…'
          : choice === 'unavailable' ? 'Analytics is off. Your browser could not save this choice.'
          : choice === 'accepted' ? 'Analytics is on for public pages.'
          : choice === 'declined' ? 'Analytics is off. You declined analytics.'
          : 'Analytics is off. You haven’t made a choice yet.'}
      </p>
      <div className="privacy-controls__actions">
        <button type="button" onClick={() => saveAnalyticsConsent('accepted')}>Accept analytics</button>
        <button type="button" onClick={() => saveAnalyticsConsent('declined')}>
          {choice === 'accepted' ? 'Withdraw consent' : 'Decline analytics'}
        </button>
      </div>
    </div>
  )
}
