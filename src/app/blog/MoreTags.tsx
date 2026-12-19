'use client'

import { useEffect, useRef } from 'react'
import type { BlogTag } from '@/lib/blog-api'

export default function MoreTags({ tags, active }: { tags: BlogTag[], active?: string }) {
  const box = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const dismiss = (event: Event) => {
      if (box.current && !box.current.contains(event.target as Node)) box.current.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  return (
    <details ref={box} className="af-tag-more" onKeyDown={event => {
      if (event.key !== 'Escape' || !box.current?.open) return
      box.current.open = false
      box.current.querySelector('summary')?.focus()
    }}>
      <summary>{tags.find(t => t.slug === active)?.name || 'More'}</summary>
      <div>
        {tags.map(t => <a key={t.slug} href={'/blog?tag=' + encodeURIComponent(t.slug)}
          aria-current={active === t.slug ? 'page' : undefined}>{t.name}</a>)}
      </div>
    </details>
  )
}
