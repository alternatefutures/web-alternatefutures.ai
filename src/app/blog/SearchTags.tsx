'use client'

import { useState, type ReactNode } from 'react'

interface Topic {
  slug: string
  name: string
  count: number
  href: string
}

const TOP_TAGS = 5

export function SearchFilters({ children, count }: { children: ReactNode; count: number }) {
  const [visible, setVisible] = useState(false)
  return (
    <aside aria-label="Refine search results">
      <button
        className="af-search-toggle" type="button" aria-controls="af-search-filters"
        aria-expanded={visible} onClick={() => setVisible(!visible)}
      >
        Filters{count ? ' (' + count + ')' : ''} <span aria-hidden="true">{visible ? '▴' : '▾'}</span>
      </button>
      <div id="af-search-filters">{children}</div>
    </aside>
  )
}

export default function SearchTags({ topics, active, all }: {
  topics: Topic[]
  active: string
  all: { href: string; count: number }
}) {
  const [expanded, setExpanded] = useState(() => topics.findIndex(tag => tag.slug === active) >= TOP_TAGS)
  const [query, setQuery] = useState('')
  const more = topics.length - TOP_TAGS
  const visible = expanded
    ? topics.filter(tag => tag.name.toLowerCase().includes(query.trim().toLowerCase()))
    : topics.slice(0, TOP_TAGS)

  return (
    <section className="af-search-filter">
      <h2>Tags</h2>
      {expanded && topics.length > 10 && (
        <input
          type="search" placeholder="Find a tag" aria-label="Find a tag"
          value={query} onChange={event => setQuery(event.target.value)}
        />
      )}
      <div id="af-search-topics">
        <a href={all.href} aria-current={!active || undefined}>All <span>{all.count}</span></a>
        {visible.map(tag => tag.count === 0 ? (
          <span className="af-search-unavailable" key={tag.slug}>{tag.name} <span>0</span></span>
        ) : (
          <a key={tag.slug} href={tag.href} aria-current={active === tag.slug || undefined}>
            {tag.name} <span>{tag.count}</span>
          </a>
        ))}
        {!visible.length && query && <p role="status">No matching tags.</p>}
      </div>
      {more > 0 && (
        <button
          type="button" aria-controls="af-search-topics" aria-expanded={expanded}
          onClick={() => { setExpanded(!expanded); setQuery('') }}
        >
          {expanded ? 'Show fewer' : '+ Show ' + more + ' more ' + (more === 1 ? 'tag' : 'tags')}
          <span aria-hidden="true">{expanded ? ' ▴' : ' ▾'}</span>
        </button>
      )}
    </section>
  )
}
