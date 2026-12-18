'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useDialog } from '../hooks/useDialog'
import {
  MARKETING_CONSENT_TEXT, MARKETING_CONSENT_VERSION, limits, isValidEmail,
  type RequestField, type RequestSource,
} from '../app/api/request-access/form'
import './RequestAccessModal.css'

interface RequestAccessModalProps {
  isOpen: boolean
  onClose: () => void
  source?: RequestSource
}

const fieldErrors = {
  name: `Use a name of up to ${limits.name} characters.`,
  email: 'Enter a valid email address, such as jane@example.com.',
  message: `Use up to ${limits.message} characters in your message.`,
}

function RequestForm({ source }: { source: RequestSource }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [invalid, setInvalid] = useState<RequestField>()
  const form = useRef<HTMLFormElement>(null)
  const confirmation = useRef<HTMLParagraphElement>(null)
  const failure = useRef<HTMLParagraphElement>(null)
  const sending = status === 'sending'

  useEffect(() => {
    if (status === 'sent') confirmation.current?.focus()
    if (status === 'error') failure.current?.focus()
    if (invalid) form.current?.querySelector<HTMLElement>(`[name="${invalid}"]`)?.focus()
  }, [status, invalid])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const values = new FormData(event.currentTarget)
    const email = String(values.get('email') ?? '').trim()
    const name = String(values.get('name') ?? '').trim()
    const message = String(values.get('message') ?? '').trim()
    const marketingConsent = values.has('marketingConsent')
    if (!isValidEmail(email)) {
      setStatus('idle')
      setInvalid('email')
      form.current?.querySelector<HTMLInputElement>('input[type="email"]')?.focus()
      return
    }

    setInvalid(undefined)
    setStatus('sending')
    try {
      const response = await fetch('/api/request-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email, source, name: name || undefined, message: message || undefined,
          marketingConsent, consentVersion: marketingConsent ? MARKETING_CONSENT_VERSION : undefined,
        }),
      })
      const result = await response.json()
      if (response.ok && result.success === true) {
        setStatus('sent')
      } else if (response.status === 400 && Object.hasOwn(fieldErrors, result.field)) {
        setInvalid(result.field)
        setStatus('idle')
      } else {
        setStatus('error')
      }
    } catch {
      setStatus('error')
    }
  }

  function validation(field: RequestField) {
    return {
      'aria-invalid': invalid === field || undefined,
      'aria-describedby': invalid === field ? 'request-field-error' : undefined,
      onChange: () => { if (invalid === field) setInvalid(undefined) },
    }
  }

  if (status === 'sent') {
    return (
      <p className="status-message success" tabIndex={-1} role="status" ref={confirmation}>
        We received your request. Our team will follow up by email.
      </p>
    )
  }

  const error = invalid && <p id="request-field-error" className="field-error" role="alert">{fieldErrors[invalid]}</p>
  return (
    <form ref={form} className="modal-form" onSubmit={submit} noValidate aria-busy={sending}>
      <div className="form-group">
        <label htmlFor="request-email">Email (required)</label>
        <input id="request-email" type="email" name="email" autoComplete="email" required
          maxLength={limits.email} readOnly={sending} {...validation('email')} />
        {invalid === 'email' && error}
      </div>
      <div className="form-group">
        <label htmlFor="request-name">Name (optional)</label>
        <input id="request-name" name="name" autoComplete="name"
          maxLength={limits.name} readOnly={sending} {...validation('name')} />
        {invalid === 'name' && error}
      </div>
      <div className="form-group">
        <label htmlFor="request-message">How can we help? (optional)</label>
        <textarea id="request-message" name="message" rows={3}
          maxLength={limits.message} readOnly={sending} {...validation('message')}
          aria-describedby={invalid === 'message' ? 'request-hint request-field-error' : 'request-hint'} />
        <p id="request-hint">Please leave out passwords and sensitive details.</p>
        {invalid === 'message' && error}
      </div>
      <label className="request-opt-in">
        <input name="marketingConsent" type="checkbox" autoComplete="off" disabled={sending} />
        <span>{MARKETING_CONSENT_TEXT} (Optional)</span>
      </label>
      <p className="request-privacy">
        We use your details to respond to your request.{' '}
        <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy policy (opens in a new tab)</a>
      </p>
      {status === 'error' && (
        <p className="status-message error" role="alert" ref={failure} tabIndex={-1}>
          We couldn’t confirm your request. Try again or email{' '}
          <a href="mailto:system@alternatefutures.ai">system@alternatefutures.ai</a>.
        </p>
      )}
      <button type="submit" className="submit-button" aria-disabled={sending} aria-live="polite">
        {sending ? 'Sending…' : 'Submit request'}
      </button>
    </form>
  )
}

export default function RequestAccessModal({ isOpen, onClose, source = 'request-access' }: RequestAccessModalProps) {
  const dialogRef = useDialog<HTMLDialogElement>(isOpen, onClose)

  useEffect(() => {
    if (!isOpen) return
    const { style } = document.body
    const original = { overflow: style.overflow, position: style.position, top: style.top, width: style.width }
    const scrollY = window.scrollY
    Object.assign(style, { overflow: 'hidden', position: 'fixed', top: `-${scrollY}px`, width: '100%' })
    return () => {
      Object.assign(style, original)
      if (scrollY) window.scrollTo({ top: scrollY, behavior: 'instant' })
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <dialog className="modal-overlay" ref={dialogRef} role="dialog" aria-modal="true"
      aria-labelledby="request-access-title"
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="modal-content">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close dialog">
          ×
        </button>
        <h2 className="modal-title" id="request-access-title">
          {source === 'get-in-touch' ? 'Talk with Alternate Futures' : 'Request access'}
        </h2>
        <RequestForm key={source} source={source} />
      </div>
    </dialog>
  )
}
