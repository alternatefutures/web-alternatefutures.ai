import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicPosts, fetchPostBySlug, fetchPublishedPosts } from './public-blog'
import { fetchPublishedPosts as page } from './blog-api'
import sources from '../content/published-posts.json'

vi.mock('./blog-api', () => ({ fetchPublishedPosts: vi.fn() }))

const removed = sources[0].slug
const current = { ...sources[1], status: 'PUBLISHED' as const, content: '', tags: [], coverImage: null }

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetAllMocks()
})

describe('public blog source', () => {
  it('uses the launch archive when there is no publishing API', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', '')
    vi.stubEnv('NEXT_PUBLIC_USE_SEED_DATA', 'false')
    expect((await fetchPostBySlug(removed))?.status).toBe('PUBLISHED')
    expect(page).not.toHaveBeenCalled()
  })

  it('keeps removals and status changes out of pages, RSS and sitemap listings', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://cms.example.test')
    vi.mocked(page).mockResolvedValue([current, { ...current, slug: removed, status: 'DRAFT' }])
    expect(await publicPosts()).toEqual([current])
    expect(await fetchPostBySlug(removed)).toBeNull()
    expect(await fetchPublishedPosts()).toEqual([current])
  })

  it('accepts an empty publication without restoring archived copies', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://cms.example.test')
    vi.mocked(page).mockResolvedValue([])
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(await publicPosts()).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  })

  it('fails closed and reports an unavailable configured API', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://cms.example.test')
    vi.mocked(page).mockResolvedValue(null)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(await publicPosts()).toEqual([])
    expect(warn).toHaveBeenCalled()
  })
})
