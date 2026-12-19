import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from './route'
import { newsletterDescription, newsletterVersion } from './consent'

const send = vi.hoisted(() => vi.fn())
vi.mock('resend', () => ({ Resend: class { emails = { send } } }))

const signup = { email: 'reader@example.org', subscribe: true, version: newsletterVersion }
function request(fields: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  return POST(new Request('https://www.alternatefutures.ai/api/newsletter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', ...headers },
    body: JSON.stringify({ ...signup, ...fields }),
  }))
}

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 'mock-only')
  vi.stubEnv('ACCESS_REQUEST_EMAIL', 'requests@example.org')
  send.mockResolvedValue({ data: { id: 'internal-reference' } })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

describe('newsletter confirmation requests', () => {
  it('requests a reply from the recipient without emailing the team or enrolling anyone', async () => {
    const response = await request({ name: 'not for email', replyTo: 'wrong@example.org' })
    expect(response.status).toBe(202)
    expect(await response.json()).toEqual({ confirmationRequested: true })
    expect(send).toHaveBeenCalledTimes(1)
    const [mail, options] = send.mock.calls[0]
    expect(mail.to).toBe(signup.email)
    expect(mail.replyTo).toBe('requests@example.org')
    expect(mail.subject).toBe('Confirm your subscription to Dispatches from the future')
    expect(mail.text).toContain('Dispatches from the future')
    expect(mail.text).toContain('Reply with “Subscribe”')
    expect(mail.text).toContain(newsletterDescription)
    expect(mail.text).toContain(newsletterVersion)
    expect(mail.text).not.toMatch(/not for email|wrong@example.org|https?:/)
    expect(mail).not.toHaveProperty('html')
    expect(options.idempotencyKey).not.toContain(signup.email)
  })

  it('uses a consistent idempotency key for repeat submissions', async () => {
    await request()
    await request({ email: '  reader@example.org ' })
    expect(send.mock.calls[0]).toEqual(send.mock.calls[1])
  })

  it.each([
    { subscribe: false }, { subscribe: 'true' }, { subscribe: undefined },
    { version: 'old' }, { email: 'bad-address' }, { email: ['reader@example.org'] },
    { email: 'one@example.org,two@example.org' }, { email: 'one@example.org\r\nCC: two@example.org' },
    { extra: 'x'.repeat(2048) },
  ])('rejects invalid input without calling the mail service', async fields => {
    expect((await request(fields)).status).toBe(400)
    expect(send).not.toHaveBeenCalled()
  })

  it('rejects cross-site, non-JSON and oversized submissions', async () => {
    expect((await request({}, { 'Sec-Fetch-Site': 'cross-site' })).status).toBe(403)
    expect((await request({}, { 'Content-Type': 'text/plain' })).status).toBe(415)
    expect((await request({}, { 'Content-Length': '9000' })).status).toBe(413)
    expect(send).not.toHaveBeenCalled()
  })

  it('does not report success or reveal data if mail is unavailable', async () => {
    send.mockResolvedValueOnce({ error: { message: signup.email } })
    send.mockRejectedValueOnce(new Error(signup.email))
    for (let n = 0; n < 2; n++) {
      const response = await request()
      expect(response.status).toBe(503)
      expect(await response.json()).toEqual({ confirmationRequested: false })
    }
    vi.stubEnv('RESEND_API_KEY', '')
    expect((await request()).status).toBe(503)
    expect(send).toHaveBeenCalledTimes(2)
  })
})
