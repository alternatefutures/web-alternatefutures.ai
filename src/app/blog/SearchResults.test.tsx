// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import type { BlogPost } from '@/lib/blog-api'
import SearchResults from './SearchResults'
import { searchPosts } from './search'

const tags = Array.from({ length: 11 }, (_, i) => ({
  id: String(i), slug: 'tag-' + i, name: 'Topic ' + i,
}))
const post: BlogPost = {
  id: '1', title: 'Local computing', slug: 'local-computing', status: 'PUBLISHED',
  publishedAt: '2026-02-28', createdAt: '2026-01-02', updatedAt: '2026-02-28',
  excerpt: 'Local tools', authorName: 'A & B', content: 'A longer story',
  coverImage: null, seoTitle: null, seoDescription: null, readingTimeMin: null, tags: [tags[1]],
}
const second = { ...post, id: '2', title: 'Stories', content: 'Computing', tags: [tags[2]], publishedAt: '2026-03-15' }

afterEach(cleanup)

describe('blog search', () => {
  it('ranks a title phrase above words spread across fields, and honors the sort and date filters', () => {
    const posts = [second, post, { ...post, id: 'hidden', status: 'DRAFT' as const }]
    const q = ' Local   COMPUTING '
    expect(searchPosts(posts, tags, { q }).items).toEqual([post, second])
    expect(searchPosts(posts, tags, { q, sort: 'newest' }).items).toEqual([second, post])
    expect(searchPosts(posts, tags, { q, sort: 'oldest' }).items).toEqual([post, second])
    const recent = searchPosts(posts, tags, { q, tag: tags[1].slug, date: 'month' }, new Date('2026-03-31'))
    expect(recent.items).toEqual([post])
    expect(recent.all).toBe(2)
    expect(recent.topics.slice(0, 3).map(tag => tag.count)).toEqual([1, 1, 0])
    expect(searchPosts(posts, tags, { date: 'year' }, new Date('2027-03-01')).items).toEqual([second])
  })

  it('paginates five at a time, preserves supported parameters and resets page on filter changes', () => {
    const posts = Array(7).fill(post)
    const query = { q: 'Local', author: 'A & B', page: '99', unexpected: 'dropped' }
    const results = searchPosts([...posts, { ...post, authorName: 'Other' }], tags, query)
    expect(results.items).toHaveLength(2)
    expect(results.page).toBe(2)
    expect(results.href({ tag: 'tag-1' })).toBe('/blog?q=Local&tag=tag-1&author=A+%26+B')
    expect(results.href({ page: 2 })).toBe('/blog?q=Local&author=A+%26+B&page=2')
  })

  it('highlights literal terms, including punctuation, and searches expanded tags locally', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <SearchResults posts={[{ ...post, title: 'Local C++' }]} tags={tags} params={{ q: 'local C++' }} />
    )
    expect(container.querySelector('h2 mark')).toHaveTextContent('Local C++')
    expect(container.querySelector('.af-search-dek mark')).toHaveTextContent('Local')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Dispatches from the future$/)
    expect(screen.getByRole('searchbox', { name: 'Search Dispatches from the future' })).toHaveValue('local C++')
    expect(screen.getByRole('search')).toHaveAttribute('method', 'get')
    await user.click(screen.getByRole('button', { name: '+ Show 6 more tags' }))
    await user.type(screen.getByRole('searchbox', { name: 'Find a tag' }), 'topic 9')
    expect(screen.getByText('Topic 9')).toHaveTextContent('Topic 9 0')
    expect(screen.queryByRole('link', { name: 'Topic 9 0' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Topic 1 1' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Show fewer' }))
    expect(screen.queryByLabelText('Find a tag')).toBeNull()
  })

  it('offers a reset, topics and the latest published post when there are no results', () => {
    render(<SearchResults posts={[post, second]} tags={tags} params={{ q: 'absent', author: post.authorName }} />)
    expect(screen.getByText('Nothing here yet.')).toBeVisible()
    expect(screen.getByText('Clear filters')).toHaveAttribute('href', '/blog?q=absent')
    expect(screen.getByText('Topic 1')).toHaveAttribute('href', '/blog?tag=tag-1')
    expect(screen.getByText(/Or start with the latest: Stories/)).toBeVisible()
    expect(screen.queryByRole('complementary')).toBeNull()
  })
})
