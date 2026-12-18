'use client'

import { Suspense, useState, useRef, useEffect, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import BrandWordmark from '../../components/BrandWordmark'
import './login.css'

export default function LoginPage() {
  return (
    <main className="login-page" id="main-content">
      <Suspense fallback={<p role="status">Loading sign-in form…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  )
}

const isStaging = process.env.NEXT_PUBLIC_STAGING === 'true'

function LoginForm() {
  const router = useRouter()
  const requestedPath = useSearchParams().get('redirect') ?? ''
  // Middleware supplies a pathname. Accept only local admin route segments.
  const redirect = /^\/admin(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(requestedPath) ? requestedPath : '/admin/blog'
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const previousStep = useRef(step)
  const verifying = step === 'code'

  useEffect(() => {
    if (previousStep.current !== step || error) field.current?.focus()
    previousStep.current = step
  }, [step, error])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    const address = email.trim()
    if (verifying ? code.length !== 6 : !address || !field.current?.validity.valid) {
      setError(verifying ? 'Enter all six digits from your email.' : 'Enter a valid email address.')
      field.current?.focus()
      return
    }

    setError('')
    setLoading(true)
    try {
      const response = await fetch(verifying ? '/api/auth/login' : '/api/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(verifying ? { email: address, code } : { email: address }),
      })
      if (!response.ok) {
        if (response.status === 429) {
          setError('Too many attempts. Wait a few minutes and try again.')
        } else if (response.status >= 500) {
          setError('Sign-in is temporarily unavailable. Please try again later.')
        } else {
          setError(verifying
            ? 'We couldn’t verify that code. Check all six digits or request a new code.'
            : 'We couldn’t send the code. Check your address and try again.')
        }
        return
      }

      if (verifying) {
        const data = await response.json()
        if (data.success !== true) {
          setError('We couldn’t confirm sign-in. Please try again.')
          return
        }
        router.replace(redirect)
      } else {
        setEmail(address)
        setStep('code')
      }
    } catch {
      setError('Couldn’t connect. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-card">
      <div className="login-logo">
        <BrandWordmark height={56} />
      </div>
      <h1 className="login-title">{verifying ? 'Enter verification code' : 'Sign in to Admin'}</h1>
      <p className="login-subtitle" id="login-help">
        {verifying
          ? <>We sent a code to <strong>{email}</strong>. Type or paste the six digits.</>
          : 'Enter your email to receive a verification code.'}
      </p>

      {isStaging && !verifying && (
        <div className="login-form">
          <button type="button" className="login-btn login-dev" disabled={loading}
            onClick={() => { setLoading(true); window.location.href = '/api/dev-login' }}>
            Dev login (staging)
          </button>
          <p>Or sign in with email below.</p>
        </div>
      )}

      <form className="login-form" onSubmit={submit} noValidate>
        <div>
          <label className="login-label" htmlFor={step}>
            {verifying ? 'Six-digit verification code' : 'Email address'}
          </label>
          <input
            key={step}
            ref={field}
            id={step}
            name={step}
            type={verifying ? 'text' : 'email'}
            inputMode={verifying ? 'numeric' : 'email'}
            autoComplete={verifying ? 'one-time-code' : 'email'}
            pattern={verifying ? '[0-9]{6}' : undefined}
            className={verifying ? 'login-input login-code-input' : 'login-input'}
            value={verifying ? code : email}
            onChange={event => {
              setError('')
              // Sanitize before limiting length so pasting “012 345” keeps all six digits.
              if (verifying) setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
              else setEmail(event.target.value)
            }}
            aria-describedby={error ? 'login-help login-error' : 'login-help'}
            aria-invalid={error ? true : undefined}
            required
            readOnly={loading}
          />
        </div>

        {error && <p id="login-error" className="login-error" role="alert">{error}</p>}
        <button type="submit" className="login-btn" aria-disabled={loading} aria-live="polite">
          {verifying
            ? (loading ? 'Verifying…' : 'Verify and sign in')
            : (loading ? 'Sending…' : 'Send verification code')}
        </button>
        {verifying && (
          <button type="button" className="login-back-btn" disabled={loading}
            onClick={() => {
              setCode('')
              setError('')
              setStep('email')
            }}>
            Change email or request a new code
          </button>
        )}
      </form>
      <a className="login-privacy" href="/privacy#uses">How we use your information</a>
    </div>
  )
}
