import { cache } from 'react'
import sources from '../content/published-posts.json'
import { fetchPublishedPosts as fromCMS, type BlogPost, type BlogTag } from './blog-api'

export type { BlogPost, BlogTag }

// The launch archive contains only articles explicitly published by the
// editorial team. Keep drafts, review notes and preview tokens out of this tree.
const archive: BlogPost[] = sources.map(({ content, tags, ...post }) => ({
  ...post,
  status: 'PUBLISHED',
  coverImage: null,
  content: content.join('\n'),
  tags: tags.map(name => {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return { id: slug, slug, name }
  }),
}))

// The bundled launch collection is only used without a publishing API.
// A configured CMS owns the entire collection, including removals. Never
// reconstruct a withdrawn article from the bundle on a partial or failed read.
export const publicPosts = cache(async (): Promise<BlogPost[]> => {
  const configured = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_USE_SEED_DATA === 'true'
  const index = new Map<string, BlogPost>()
  if (!configured) {
    for (const post of archive) index.set(post.slug, post)
  } else {
    const limit = 50
    for (let offset = 0; ; offset += limit) {
      const batch = await fromCMS(limit, offset)
      if (batch === null) {
        console.warn('Publishing API unavailable. Withholding the blog listing.')
        return []
      }
      let added = 0
      for (const post of batch) {
        if (post.status !== 'PUBLISHED' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug)) continue
        if (!index.has(post.slug)) added++
        index.set(post.slug, post)
      }
      if (batch.length < limit || !added) break
    }
  }
  return [...index.values()].sort((a, b) =>
    Date.parse(b.publishedAt || b.createdAt) - Date.parse(a.publishedAt || a.createdAt))
})

export async function fetchPublishedPosts(limit = 50, offset = 0) {
  return (await publicPosts()).slice(offset, offset + limit)
}

export async function fetchPostBySlug(slug: string) {
  return (await publicPosts()).find(post => post.slug === slug) || null
}

const order = ['update', 'press-release', 'news', 'product', 'tutorial', 'use-cases']
export function publicTags(posts: BlogPost[]): BlogTag[] {
  const topics = new Map(posts.flatMap(post => post.tags.map(tag => [tag.slug, tag] as const)))
  const rank = (slug: string) => order.includes(slug) ? order.indexOf(slug) : order.length
  return [...topics.values()].sort((a, b) => rank(a.slug) - rank(b.slug))
}
