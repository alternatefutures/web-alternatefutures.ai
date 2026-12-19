import type { BlogPost, BlogTag } from '@/lib/blog-api'
import { Kicker, PostMeta, PublicationTitle, coverFor } from './Editorial'
import { searchLabel } from './publication'
import { highlightPattern, QUERY_LIMIT, searchPosts, type SearchParams } from './search'
import SearchTags, { SearchFilters } from './SearchTags'
import './search.css'

interface Props {
  posts: BlogPost[]
  tags: BlogTag[]
  params: SearchParams
}

const sorts = { '': 'Most relevant', newest: 'Newest first', oldest: 'Oldest first' }
const dates = { '': 'Any time', month: 'Past month', year: 'Past year' }

function highlight(text: string, pattern: RegExp | null) {
  if (!pattern) return text
  return text.split(pattern).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part)
}

function Pagination({ results }: { results: ReturnType<typeof searchPosts> }) {
  const { offset, items, total, page, pages, href } = results
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i)
  return (
    <div className="af-search-pagination">
      <p>Showing {offset + 1}–{offset + items.length} of {total}</p>
      {pages > 1 && (
        <nav aria-label="Search results pages">
          {page > 1 && <a rel="prev" href={href({ page: page - 1 })}>← Previous</a>}
          {numbers.map(number => (
            <a
              key={number} href={href({ page: number })} aria-label={'Page ' + number}
              aria-current={number === page ? 'page' : undefined}
            >
              {number}
            </a>
          ))}
          {page < pages && <a rel="next" href={href({ page: page + 1 })}>Next →</a>}
        </nav>
      )}
    </div>
  )
}

function EmptyResults({ tags, posts, reset }: Pick<Props, 'tags' | 'posts'> & { reset?: string }) {
  const [latest] = posts.filter(post => post.status === 'PUBLISHED')
    .sort((a, b) => Date.parse(b.publishedAt || b.createdAt) - Date.parse(a.publishedAt || a.createdAt))
  return (
    <section className="af-search-empty">
      <h2>Nothing here yet.</h2>
      {reset && <a href={reset}>Clear filters</a>}
      {tags.length ? (
        <>
          <p>Try a different word, check the spelling, or browse by tag:</p>
          <nav className="af-blog-chips" aria-label="Browse by tag">
            {tags.map(tag => (
              <a key={tag.slug} href={'/blog?tag=' + encodeURIComponent(tag.slug)}>{tag.name}</a>
            ))}
          </nav>
        </>
      ) : <p>Try a different word or check the spelling.</p>}
      {latest && (
        <a href={'/blog/' + encodeURIComponent(latest.slug)}>Or start with the latest: {latest.title} →</a>
      )}
    </section>
  )
}

export default function SearchResults({ posts, tags, params }: Props) {
  const results = searchPosts(posts, tags, params)
  const { q, total, filters, href, all, topics, authors, items } = results
  const { tag, author, date, sort } = filters
  const pattern = highlightPattern(q)
  return (
    <div className="af-blog-inner af-search">
      <header className="af-search-masthead">
        <PublicationTitle />
        <a href="/blog">← All posts</a>
      </header>
      <form className="af-search-field" role="search" method="get" action="/blog">
        <button type="submit" aria-label={searchLabel}>
          <img src="/blog/editorial/search-large.svg" width={26} height={26} alt="" />
        </button>
        <input
          type="search" aria-label={searchLabel} name="q" placeholder="Search posts"
          defaultValue={q} maxLength={QUERY_LIMIT}
        />
        {Object.entries(filters).map(([key, value]) => value && (
          <input key={key} type="hidden" name={key} value={value} />
        ))}
        <a href="/blog" aria-label="Clear search and filters">Clear&nbsp; <span aria-hidden="true">✕</span></a>
      </form>
      <div className="af-search-summary">
        <p>{total} {total === 1 ? 'result' : 'results'}{q && ' for “' + q + '”'}</p>
        {total > 0 && (
          <details className="af-search-sort">
            <summary>Sort:&nbsp; {sorts[sort]} <span aria-hidden="true">▾</span></summary>
            <div>
              {Object.entries(sorts).map(([value, label]) => (
                <a key={value} href={href({ sort: value })} aria-current={sort === value || undefined}>
                  {label}
                </a>
              ))}
            </div>
          </details>
        )}
      </div>
      {total === 0 ? (
        <EmptyResults
          tags={tags} posts={posts}
          reset={tag || author || date ? href({ tag: '', author: '', date: '' }) : undefined}
        />
      ) : (
        <div className="af-search-body">
          <SearchFilters count={[tag, date, author].filter(Boolean).length}>
            {topics.length > 0 && (
              <SearchTags
                topics={topics.map(topic => ({ ...topic, href: href({ tag: topic.slug }) }))}
                active={tag} all={{ count: all, href: href({ tag: '' }) }}
              />
            )}
            <section className="af-search-filter">
              <h2>Date</h2>
              {Object.entries(dates).map(([value, label]) => (
                <a key={value} href={href({ date: value })} aria-current={date === value || undefined}>
                  {label}
                </a>
              ))}
            </section>
            {!!authors.length && (
              <section className="af-search-filter">
                <h2>Author</h2>
                <a href={href({ author: '' })} aria-current={!author || undefined}>All authors</a>
                {authors.map(name => (
                  <a key={name} href={href({ author: name })} aria-current={author === name || undefined}>
                    {name}
                  </a>
                ))}
              </section>
            )}
          </SearchFilters>
          <section aria-label="Search results">
            {items.map(post => (
              <article key={post.id} className="af-search-result">
                <div>
                  <Kicker post={post} />
                  <h2>
                    <a href={'/blog/' + encodeURIComponent(post.slug)}>{highlight(post.title, pattern)}</a>
                  </h2>
                  {post.excerpt && <p className="af-search-dek">{highlight(post.excerpt, pattern)}</p>}
                  <PostMeta post={post} />
                </div>
                <img src={coverFor(post)} alt="" loading="lazy" width={220} height={147} />
              </article>
            ))}
            <Pagination results={results} />
          </section>
        </div>
      )}
    </div>
  )
}
