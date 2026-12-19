import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { isValidEmail } from '../request-access/form'
import { newsletterDescription, newsletterVersion } from './consent'
import { publicationName } from '../../blog/publication'

const maxBytes = 2048

// A single address and version fit well within this cap. Check the stream
// as well as Content-Length so a chunked upload cannot exceed it.
async function readForm(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) return null
  const bytes = new Uint8Array(maxBytes)
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    if (value.byteLength > maxBytes - size) {
      await reader.cancel()
      return null
    }
    bytes.set(value, size)
    size += value.byteLength
  }
  return JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)))
}

function reply(status: number) {
  return NextResponse.json({ confirmationRequested: status === 202 }, {
    status, headers: { 'Cache-Control': 'no-store' },
  })
}

export async function POST(request: Request) {
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return reply(403)
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return reply(415)
  }
  if (Number(request.headers.get('content-length')) > maxBytes) return reply(413)

  const form = await readForm(request).catch(() => null)
  if (form?.subscribe !== true || form.version !== newsletterVersion || typeof form.email !== 'string') {
    return reply(400)
  }
  const email = form.email.trim()
  if (!isValidEmail(email)) return reply(400)

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return reply(503)

  // A reply from the mailbox owner is the confirmation for the team to
  // process. Never edit an audience, undo an opt-out, or auto-enroll here.
  const date = new Date().toISOString().slice(0, 10)
  const key = createHash('sha256').update(email.toLowerCase()).digest('hex')
  try {
    const resend = new Resend(apiKey)
    const result = await resend.emails.send({
      from: 'Alternate Futures <noreply@updates.alternatefutures.ai>',
      to: email,
      replyTo: process.env.ACCESS_REQUEST_EMAIL || 'system@alternatefutures.ai',
      subject: `Confirm your subscription to ${publicationName}`,
      text: [
        `Reply with “Subscribe” to confirm you want to receive ${publicationName} from Alternate Futures.`,
        newsletterDescription,
        'Our team will process your reply. You can unsubscribe at any time.',
        'If you didn’t request this newsletter, ignore this email. No subscription will be created.',
        `Requested through the ${publicationName} signup form on ${date} (UTC). Notice version ${newsletterVersion}.`,
      ].join('\n\n'),
    }, { idempotencyKey: `af-blog-${newsletterVersion}-${date}-${key}` })
    if (result.error || !result.data?.id) return reply(503)
    return reply(202)
  } catch {
    return reply(503)
  }
}
