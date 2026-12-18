import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import {
  MARKETING_CONSENT_TEXT, MARKETING_CONSENT_VERSION, isValidEmail, limits,
  type RequestField, type RequestSource,
} from './form'

const segments = {
  'get-in-touch': 'a997de34-7247-4925-a133-cf76f8e999d5',
  'request-access': '59f49eeb-db95-4d93-b52f-1b7042e08d96',
}

function invalid(field?: RequestField) {
  return NextResponse.json({ error: 'Check your request and try again.', field }, { status: 400 })
}

async function subscribe(resend: Resend, email: string, source: RequestSource) {
  // The SDK interpolates the email into a URL path without escaping it.
  const existing = await resend.contacts.get({ email: encodeURIComponent(email) })
  const segmentId = segments[source]
  if (existing.data) {
    // Never change an unsubscribe or a topic preference, even on a new opt-in.
    if (existing.data.unsubscribed !== false) return
    const result = await resend.contacts.segments.add({ contactId: existing.data.id, segmentId })
    if (result.error) throw new Error('Could not add contact to segment')
    return
  }

  // A failed lookup is not permission to create a new contact.
  if (existing.error?.name !== 'not_found' || existing.error.statusCode !== 404) {
    throw new Error('Could not check contact preferences')
  }
  const result = await resend.contacts.create({ email, segments: [{ id: segmentId }] })
  if (result.error) throw new Error('Could not create contact')
}

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return NextResponse.json({ error: 'Submit from the website.' }, { status: 403 })
  }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return NextResponse.json({ error: 'Expected JSON.' }, { status: 415 })
  }
  if (Number(request.headers.get('content-length')) > 16_384) {
    return NextResponse.json({ error: 'Request too large.' }, { status: 413 })
  }

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid()
  const source: RequestSource = body.source ?? 'request-access'
  if (source !== 'request-access' && source !== 'get-in-touch') return invalid()

  if (typeof body.email !== 'string' || !isValidEmail(body.email.trim())) return invalid('email')
  const email = body.email.trim()
  const name = body.name ?? ''
  const message = body.message ?? ''
  if (typeof name !== 'string' || name.length > limits.name || /[\r\n]/.test(name) || name.includes('\0')) return invalid('name')
  if (typeof message !== 'string' || message.length > limits.message || message.includes('\0')) return invalid('message')

  const optedIn = body.marketingConsent === true && body.consentVersion === MARKETING_CONSENT_VERSION
  const isContact = source === 'get-in-touch'
  const receipt = [
    `Request type: ${source}`,
    `Received at: ${new Date().toISOString()}`,
    `Marketing consent: ${optedIn ? 'YES' : 'NO'}`,
    optedIn && `Consent wording (${MARKETING_CONSENT_VERSION}): ${MARKETING_CONSENT_TEXT}`,
    `Email: ${email}`,
    name.trim() && `Name: ${name.trim()}`,
    message.trim() && `Message:\n> ${message.trim().replace(/\r\n?|\n/g, '\n> ')}`,
  ].filter(Boolean).join('\n')

  // Construct the client only at request time. The build has no API key.
  const key = process.env.RESEND_API_KEY
  const unavailable = () => NextResponse.json({ error: 'Unable to send your request.' }, { status: 503 })
  if (!key) return unavailable()
  const resend = new Resend(key)
  try {
    const notification = await resend.emails.send({
      from: 'Access Requests <noreply@updates.alternatefutures.ai>',
      to: process.env.ACCESS_REQUEST_EMAIL || 'system@alternatefutures.ai',
      subject: isContact ? 'New contact request' : 'New access request',
      text: receipt,
      replyTo: email,
    })
    if (notification.error || !notification.data?.id) return unavailable()
  } catch {
    return unavailable()
  }

  // Once the team has the request, an optional service failure must not
  // trigger another submission. Never expose list membership or provider data.
  try {
    const acknowledgement = await resend.emails.send({
      from: 'Alternate Futures <noreply@updates.alternatefutures.ai>',
      to: email,
      subject: isContact ? 'We received your message' : 'We received your access request',
      text: 'Thanks for contacting Alternate Futures. Our team received your request and will follow up by email. If you did not send this request, you can ignore this email.',
    })
    if (acknowledgement.error) console.warn('Request confirmation was not accepted.')
  } catch {
    console.warn('Request confirmation could not be sent.')
  }
  if (optedIn) {
    try {
      await subscribe(resend, email, source)
    } catch {
      console.warn('Could not process the optional marketing request.')
    }
  }
  return NextResponse.json({ success: true })
}
