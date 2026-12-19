// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import Newsletter from '../../blog/Newsletter'
import { newsletterVersion } from './consent'

const post = vi.fn()
beforeEach(() => {
  vi.stubGlobal('fetch', post)
  post.mockResolvedValue({ ok: true, json: async () => ({ confirmationRequested: true }) })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('Dispatches from the future newsletter', () => {
  it('validates, accepts a keyboard request and explains the remaining confirmation', async () => {
    const user = userEvent.setup()
    render(<Newsletter />)
    const input = screen.getByLabelText('Email address')
    expect(screen.getByRole('region', { name: 'Subscribe to Dispatches from the future' })).toHaveAttribute('id', 'subscribe')
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy#marketing')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(post).not.toHaveBeenCalled()
    expect(input).toHaveFocus()
    expect(input).toHaveAccessibleDescription(/Enter a valid email/)
    await user.type(input, 'reader@example.org{Enter}')
    const status = await screen.findByRole('status')
    expect(status).toHaveFocus()
    expect(status).toHaveTextContent('Reply “Subscribe”')
    expect(status).toHaveTextContent('Dispatches from the future')
    expect(post).toHaveBeenCalledTimes(1)
    expect(post.mock.calls[0][0]).toBe('/api/newsletter')
    expect(JSON.parse(post.mock.calls[0][1].body)).toEqual({
      email: 'reader@example.org', subscribe: true, version: newsletterVersion,
    })
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('leaves the address editable and offers RSS when confirmation is unavailable', async () => {
    const user = userEvent.setup()
    post.mockResolvedValueOnce({ ok: false })
    render(<Newsletter />)
    const input = screen.getByLabelText('Email address')
    await user.type(input, 'reader@example.org{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again later')
    expect(screen.getByRole('link', { name: /RSS/ })).toHaveAttribute('href', '/blog/rss.xml')
    expect(input).toHaveValue('reader@example.org')
    expect(input).not.toHaveAttribute('readonly')
  })
})
