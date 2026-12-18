// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import RequestAccessModal from './RequestAccessModal'
import { MARKETING_CONSENT_VERSION } from '../app/api/request-access/form'

const post = vi.fn()
const submit = () => screen.getByRole('button', { name: 'Submit request' })
const email = () => screen.getByLabelText('Email (required)')
const consent = () => screen.getByRole('checkbox', { name: /Email me occasional product updates/ })

beforeEach(() => {
  post.mockResolvedValue({ ok: true, json: async () => ({ success: true }) })
  vi.stubGlobal('fetch', post)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('contact dialog', () => {
  it('makes marketing optional and allows a request with only an email', async () => {
    const user = userEvent.setup()
    const close = vi.fn()
    render(<RequestAccessModal isOpen onClose={close} source="get-in-touch" />)
    expect(screen.getByRole('dialog', { name: 'Talk with Alternate Futures' })).toBeVisible()
    expect(screen.getByRole('link', { name: /Privacy policy/ })).toHaveAttribute('href', '/privacy')
    expect(consent()).not.toBeChecked()
    expect(consent()).not.toBeRequired()
    await user.type(email(), 'visitor@example.org')
    await user.click(submit())
    expect(JSON.parse(post.mock.calls[0][1].body)).toEqual({
      email: 'visitor@example.org', source: 'get-in-touch', marketingConsent: false,
    })
    expect(await screen.findByRole('status')).toHaveFocus()
    expect(close).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('sends the current version only with affirmative consent and clears drafts after close', async () => {
    const user = userEvent.setup()
    const props = { onClose: vi.fn() }
    const view = render(<RequestAccessModal isOpen {...props} />)
    await user.type(email(), 'visitor@example.org')
    await user.click(consent())
    await user.click(submit())
    expect(JSON.parse(post.mock.calls[0][1].body)).toEqual({
      email: 'visitor@example.org', source: 'request-access', marketingConsent: true, consentVersion: MARKETING_CONSENT_VERSION,
    })
    view.rerender(<RequestAccessModal isOpen={false} {...props} />)
    view.rerender(<RequestAccessModal isOpen {...props} />)
    expect(consent()).not.toBeChecked()
    expect(email()).toHaveValue('')
  })

  it('focuses the invalid field, preserves input after an error, and allows retry', async () => {
    const user = userEvent.setup()
    post.mockRejectedValueOnce(new Error('offline'))
    render(<RequestAccessModal isOpen onClose={vi.fn()} />)
    await user.click(submit())
    expect(post).not.toHaveBeenCalled()
    expect(email()).toHaveFocus()
    expect(email()).toHaveAccessibleDescription(/Enter a valid email/)
    await user.type(email(), 'visitor@example.org')
    await user.click(submit())
    expect(await screen.findByRole('alert')).toHaveFocus()
    expect(email()).toHaveValue('visitor@example.org')
    await user.click(submit())
    expect(await screen.findByRole('status')).toHaveTextContent('We received your request')
  })

  it('cycles keyboard focus, supports Escape and restores the trigger', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()
    const view = render(<RequestAccessModal isOpen onClose={onClose} />)
    const close = screen.getByRole('button', { name: 'Close dialog' })
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(submit()).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
    view.rerender(<RequestAccessModal isOpen={false} onClose={onClose} />)
    await waitFor(() => expect(trigger).toHaveFocus())
    trigger.remove()
  })
})
