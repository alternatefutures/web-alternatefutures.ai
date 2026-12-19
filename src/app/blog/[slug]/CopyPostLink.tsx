'use client'

import { useEffect, useState } from 'react'

export default function CopyPostLink({ url }: { url: string }) {
  const [state, setState] = useState<'ready' | 'copied' | 'manual'>('ready')

  useEffect(() => {
    if (state !== 'copied') return
    const timer = window.setTimeout(() => setState('ready'), 3000)
    return () => window.clearTimeout(timer)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('manual')
    }
  }

  return (
    <>
      <button type="button" onClick={copy}>
        <span aria-live="polite">{state === 'copied' ? 'Copied!' : 'Copy link'}</span>
      </button>
      {state === 'manual' && (
        <label className="af-post-manual">
          <span role="status">Select and copy the article link</span>
          <input type="text" readOnly value={url} onFocus={event => event.currentTarget.select()} />
        </label>
      )}
    </>
  )
}
