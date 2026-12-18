import type { BlogPost, BlogTag } from '@/lib/blog-api'

export const QUERY_LIMIT = 200
const PAGE_SIZE = 5

export type SearchParams = Record<string, string | undefined>

function postTime(post: BlogPost) {
  return Date.parse(post.publishedAt || post.createdAt)
}

function cutoff(date: string, now: Date) {
  if (!date) return -Infinity
  const start = new Date(now)
  // Clamp the 29th–31st when the target month is shorter.
  start.setUTCMonth(start.getUTCMonth() - (date === 'month' ? 1 : 12))
  if (start.getUTCDate() !== now.getUTCDate()) start.setUTCDate(0)
  return start.getTime()
}

function relevance(post: BlogPost, phrase: string, words: string[]) {
  if (!phrase) return 0
  const title = post.title.toLowerCase()
  const excerpt = post.excerpt?.toLowerCase() || ''
  const byline = [post.authorName, ...post.tags.map(tag => tag.name)].join(' ').toLowerCase()
  const body = post.content.toLowerCase()
  let score = title.includes(phrase) ? 10 : excerpt.includes(phrase) ? 5 : 0
  for (const word of words) {
    if (title.includes(word)) score += 4
    else if (excerpt.includes(word)) score += 3
    else if (byline.includes(word)) score += 2
    else if (body.includes(word)) score += 1
    else return -1
  }
  return score
}

export function highlightPattern(query: string) {
  if (!query) return null
  // Prefer the whole phrase, then individual terms. Treat punctuation literally.
  const words = query.split(' ').sort((a, b) => b.length - a.length)
  const choices = [...new Set([query, ...words])].map(text => text.replace(/[.*+?^{}$()|[\]\\]/g, '\\$&'))
  return new RegExp('(' + choices.join('|') + ')', 'iu')
}

export function searchPosts(posts: BlogPost[], tags: BlogTag[], params: SearchParams, now = new Date()) {
  const q = (params.q || '').slice(0, QUERY_LIMIT).trim().replace(/\s+/g, ' ')
  const phrase = q.toLowerCase()
  const words = [...new Set(phrase.split(' '))]
  const tag = params.tag || ''
  const author = params.author || ''
  const date = params.date === 'month' || params.date === 'year' ? params.date : ''
  const sort = params.sort === 'newest' || params.sort === 'oldest' ? params.sort : ''
  const since = cutoff(date, now)
  const published = posts.filter(post => post.status === 'PUBLISHED')
  const authors = [...new Set(published.map(post => post.authorName).filter(Boolean))].sort()
  const matches = published
    .filter(post => (!author || post.authorName === author) && postTime(post) >= since)
    .map(post => ({ post, score: relevance(post, phrase, words) }))
    .filter(match => match.score >= 0)

  // Count before filtering by tag so readers can compare other topics.
  const counts = new Map<string, number>()
  for (const { post } of matches) {
    for (const { slug } of post.tags) counts.set(slug, (counts.get(slug) || 0) + 1)
  }
  const topics = tags.map(({ name, slug }) => ({ name, slug, count: counts.get(slug) || 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'))
  const results = matches
    .filter(({ post }) => !tag || post.tags.some(topic => topic.slug === tag))
    .sort((a, b) => {
      const recent = postTime(b.post) - postTime(a.post)
      if (sort === 'oldest') return -recent
      return sort === 'newest' ? recent : b.score - a.score || recent
    })

  const total = results.length
  const pages = Math.ceil(total / PAGE_SIZE)
  const page = Math.max(1, Math.min(pages, Math.floor(Number(params.page)) || 1))
  const offset = (page - 1) * PAGE_SIZE
  const items = results.slice(offset, offset + PAGE_SIZE).map(({ post }) => post)
  const filters = { tag, author, date, sort } as const

  // Carry only supported fields. Changing any filter returns to the first page.
  function href(change: Partial<Record<keyof typeof filters, string>> & { page?: number }) {
    const search = new URLSearchParams({ q })
    const { page, ...next } = change
    for (const [key, value] of Object.entries({ ...filters, ...next })) {
      if (value) search.set(key, value)
    }
    if (page && page > 1) search.set('page', String(page))
    return '/blog?' + search
  }

  return { q, filters, href, topics, authors, all: matches.length, total, pages, page, offset, items }
}
