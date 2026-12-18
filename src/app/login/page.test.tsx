// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from './page'

const navigation = vi.hoisted(() => ({ replace: vi.fn(), path: '/admin/blog' }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: navigation.replace }),
  useSearchParams: () => new URLSearchParams({ redirect: navigation.path }),
}))
vi.mock('../../components/BrandWordmark', () => ({ default: () => null }))

const post = vi.fn()
beforeEach(() => {
  vi.stubGlobal('fetch', post)
  post.mockResolvedValue({ ok: true, json: async () => ({ success: true }) })
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

async function requestCode() {
  const user = userEvent.setup()
  render(<LoginPage />)
  const field = screen.getByLabelText('Email address')
  expect(field).toHaveAttribute('autocomplete', 'email')
  await user.type(field, 'visitor@example.org')
  await user.click(screen.getByRole('button', { name: 'Send verification code' }))
  const code = await screen.findByLabelText('Six-digit verification code')
  expect(code).toHaveFocus()
  expect(code).toHaveAttribute('inputmode', 'numeric')
  expect(code).toHaveAttribute('autocomplete', 'one-time-code')
  return { code, user }
}

describe('admin sign-in', () => {
  it('announces incomplete codes, keeps focus and returns to the email step', async () => {
    const { code, user } = await requestCode()
    expect(screen.getByRole('main')).toContainElement(code)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/privacy#uses')
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    await user.type(code, '123')
    await user.click(screen.getByRole('button', { name: 'Verify and sign in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter all six digits')
    expect(code).toHaveFocus()
    expect(post).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: /Change email/ }))
    expect(screen.getByLabelText('Email address')).toHaveFocus()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it.each([
    ['/admin/brand/voice', '/admin/brand/voice'],
    ['/admin/../login', '/admin/blog'],
    ['//example.org/admin', '/admin/blog'],
  ])('keeps pasted digits and restricts redirects from %s', async (requested, expected) => {
    navigation.path = requested
    const { code, user } = await requestCode()
    await user.paste('012 345')
    expect(code).toHaveValue('012345')
    await user.keyboard('{Enter}')
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith(expected))
    expect(JSON.parse(post.mock.calls[1][1].body)).toEqual({ email: 'visitor@example.org', code: '012345' })
  })
})
