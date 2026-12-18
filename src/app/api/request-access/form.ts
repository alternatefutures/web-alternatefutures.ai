// Shared by the form and its server-side consent receipt. Change the version
// with the wording so a stale form cannot grant permission under new terms.
export const MARKETING_CONSENT_VERSION = '2026-12-18'
export const MARKETING_CONSENT_TEXT =
  'Email me occasional product updates and news from Alternate Futures. I can unsubscribe at any time.'

export const limits = { name: 100, email: 254, message: 2000 }
export type RequestSource = 'get-in-touch' | 'request-access'
export type RequestField = keyof typeof limits

// Accept just one mailbox, never a display name, list or line break.
export function isValidEmail(email: string) {
  return email.length <= limits.email &&
    /^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(email) &&
    !email.includes('..') && !email.startsWith('.') && !email.includes('.@')
}
