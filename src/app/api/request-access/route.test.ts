import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MARKETING_CONSENT_TEXT, MARKETING_CONSENT_VERSION, limits } from './form'
import { POST } from './route'

const mock = vi.hoisted(() => ({
  send: vi.fn(), get: vi.fn(), create: vi.fn(), add: vi.fn(),
}))
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: mock.send }
    contacts = { get: mock.get, create: mock.create, segments: { add: mock.add } }
  },
}))

const email = 'jane@example.org'
const optIn = { marketingConsent: true, consentVersion: MARKETING_CONSENT_VERSION }

function submit(fields: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  return POST(new Request('https://www.alternatefutures.ai/api/request-access', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ email, ...fields }),
  }))
}

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 'test-only')
  vi.stubEnv('ACCESS_REQUEST_EMAIL', 'team@example.org')
  mock.send.mockResolvedValue({ data: { id: 'sent' }, error: null })
  mock.get.mockResolvedValue({ data: null, error: { name: 'not_found', statusCode: 404 } })
  mock.create.mockResolvedValue({ data: { id: 'new' }, error: null })
  mock.add.mockResolvedValue({ data: { id: 'existing' }, error: null })
})

afterEach(() => {
  vi.resetAllMocks()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('request access', () => {
  it.each([{}, { marketingConsent: false }, { marketingConsent: 'true', consentVersion: MARKETING_CONSENT_VERSION },
    { marketingConsent: true }, { ...optIn, consentVersion: 'stale' }])(
    'handles the request without marketing for %j', async fields => {
      const response = await submit({ ...fields, github: 'profile', socialLink: 'social', message: 'Personal message' })
      expect(await response.json()).toEqual({ success: true })
      expect(mock.get).not.toHaveBeenCalled()
      expect(mock.create).not.toHaveBeenCalled()
      expect(mock.add).not.toHaveBeenCalled()
      expect(mock.send).toHaveBeenCalledTimes(2)
      const [team, visitor] = mock.send.mock.calls.map(call => call[0])
      expect(team).toMatchObject({ replyTo: email, to: 'team@example.org' })
      expect(team.text).toContain('Marketing consent: NO')
      expect(team.text).toContain('Personal message')
      expect(team.text).not.toMatch(/profile|social/)
      expect(visitor.to).toBe(email)
      expect(visitor.text).not.toMatch(/Personal message|product updates|https?:/)
      expect(visitor).not.toHaveProperty('html')
      expect(visitor).not.toHaveProperty('template')
    },
  )

  it('records affirmative evidence in the team email and sends only email and segment to the contact list', async () => {
    const response = await submit({
      ...optIn, source: 'get-in-touch', name: 'Jane', message: 'Product question', consentedAt: 'forged',
    })
    expect(response.status).toBe(200)
    const team = mock.send.mock.calls[0][0]
    expect(team.text).toContain('get-in-touch')
    expect(team.text).toContain('Marketing consent: YES')
    expect(team.text).toContain(MARKETING_CONSENT_TEXT)
    expect(team.text).toContain(MARKETING_CONSENT_VERSION)
    expect(team.text).toMatch(/Received at: \d{4}-\d\d-\d\dT/)
    expect(team.text).not.toContain('forged')
    expect(mock.create).toHaveBeenCalledWith({ email, segments: [{ id: expect.any(String) }] })
    expect(mock.send.mock.calls[1][0].subject).toContain('message')
  })

  it('leaves existing unsubscribe preferences untouched', async () => {
    mock.get.mockResolvedValue({ data: { id: 'existing', unsubscribed: true } })
    expect((await submit(optIn)).status).toBe(200)
    expect(mock.create).not.toHaveBeenCalled()
    expect(mock.add).not.toHaveBeenCalled()
  })

  it('adds only the selected segment for a subscribed contact', async () => {
    mock.get.mockResolvedValue({ data: { id: 'existing', unsubscribed: false } })
    expect((await submit(optIn)).status).toBe(200)
    expect(mock.add).toHaveBeenCalledWith({ contactId: 'existing', segmentId: expect.any(String) })
    expect(mock.create).not.toHaveBeenCalled()
  })

  it('does not subscribe on an indeterminate lookup or leak provider errors', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mock.get.mockResolvedValue({ data: null, error: { name: 'restricted_api_key', statusCode: 403 } })
    mock.send.mockResolvedValueOnce({ data: { id: 'team' } }).mockRejectedValueOnce(new Error(email))
    expect(await (await submit(optIn)).json()).toEqual({ success: true })
    expect(mock.create).not.toHaveBeenCalled()
    expect(mock.add).not.toHaveBeenCalled()
    expect(JSON.stringify(warn.mock.calls)).not.toContain(email)
  })

  it('reports a rejected team notification before other mail or marketing processing', async () => {
    mock.send.mockResolvedValueOnce({ data: null, error: { message: email } })
    const response = await submit(optIn)
    expect(response.status).toBe(503)
    expect(await response.text()).not.toContain(email)
    expect(mock.send).toHaveBeenCalledTimes(1)
    expect(mock.get).not.toHaveBeenCalled()
  })

  it.each([{ email: '' }, { email: 'bad' }, { email: 'a@b.test,c@d.test' },
    { email: 'a@b.test\r\nBcc: c@d.test' }, { name: {} }, { message: 'x'.repeat(limits.message + 1) },
    { source: 'unknown' }])('rejects malformed input before any email activity', async fields => {
    expect((await submit({ ...fields, ...optIn })).status).toBe(400)
    expect(mock.send).not.toHaveBeenCalled()
    expect(mock.get).not.toHaveBeenCalled()
  })

  it('rejects cross-site requests, non-JSON and oversized submissions', async () => {
    expect((await submit({}, { 'Sec-Fetch-Site': 'cross-site' })).status).toBe(403)
    expect((await submit({}, { 'Content-Type': 'text/plain' })).status).toBe(415)
    expect((await submit({}, { 'Content-Length': '64000' })).status).toBe(413)
    expect(mock.send).not.toHaveBeenCalled()
  })
})
