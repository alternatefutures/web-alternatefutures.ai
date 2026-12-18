'use client'

import { useEffect, useState } from 'react'

interface CopyButtonProps {
  text: string
}

export default function CopyButton({ text }: CopyButtonProps) {
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 4000)
    return () => window.clearTimeout(timer)
  }, [message])

  async function handleCopy() {
    setMessage('')
    try {
      await navigator.clipboard.writeText(text)
      setMessage('Copied!')
    } catch {
      setMessage('Could not copy. Select the text and copy it manually.')
    }
  }

  return (
    <>
      <button
        className="terminal-copy"
        onClick={handleCopy}
        type="button"
        aria-label="Copy to clipboard"
        style={{ cursor: 'pointer', background: 'none', border: 'none', font: 'inherit', color: 'inherit', minHeight: 32 }}
      >
        Copy
      </button>
      <span role="status">{message && ` ${message}`}</span>
    </>
  )
}
