import { Metadata } from 'next'
import Link from 'next/link'
import { fetchPublishedPosts, fetchTags, type BlogPost } from '@/lib/blog-api'
import { articleImage } from './article'

interface BlogPageProps {
  searchParams: Promise<{ tag?: string; page?: string }>
}

const POSTS_PER_PAGE = 12

export async function generateMetadata({
  searchParams,
}: BlogPageProps): Promise<Metadata> {
  const params = await searchParams
  const page = Math.max(1, parseInt(params.page || '1', 10))
  const filtered = Boolean(params.tag)
  const canonical = page > 1 ? `/blog?page=${page}` : '/blog'

  return {
    title: page > 1 ? `Blog — Page ${page}` : 'Blog',
    description:
      'Insights on AI infrastructure, cloud computing, agent systems, Web3 hosting, and human-computer alignment from Alternate Futures.',
    alternates: { canonical: filtered ? '/blog' : canonical },
    robots: filtered ? { index: false, follow: true } : undefined,
    openGraph: {
      title: page > 1 ? `Alternate Futures Blog — Page ${page}` : 'Alternate Futures Blog',
      description:
        'Practical writing about AI infrastructure, cloud computing, agent systems, and human-computer alignment.',
      url: canonical,
    },
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function PostCard({ post }: { post: BlogPost }) {
  const cover = articleImage(post.coverImage)
  return (
    <Link href={`/blog/${post.slug}`} className="blog-post-card" aria-labelledby={`post-${post.id}`}>
      {cover ? (
        <img
          src={cover}
          alt=""
          className="blog-post-card-image"
          loading="lazy"
        />
      ) : (
        <div className="blog-post-card-image-placeholder" aria-hidden="true">
          <span>AF</span>
        </div>
      )}
      <div className="blog-post-card-body">
        {post.tags.length > 0 && (
          <div className="blog-post-card-tags">
            {post.tags.map((tag) => (
              <span key={tag.id} className="blog-tag-chip">
                {tag.name}
              </span>
            ))}
          </div>
        )}
        <h2 id={`post-${post.id}`} className="blog-post-card-title">{post.title}</h2>
        {post.excerpt && (
          <p className="blog-post-card-excerpt">{post.excerpt}</p>
        )}
        <div className="blog-post-card-meta">
          <span>{formatDate(post.publishedAt)}</span>
          {post.readingTimeMin && <span>{post.readingTimeMin} min read</span>}
        </div>
      </div>
    </Link>
  )
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const params = await searchParams
  const activeTag = params.tag || null
  const page = Math.max(1, parseInt(params.page || '1', 10))

  let posts: BlogPost[] = []
  let tags: { id: string; name: string; slug: string }[] = []

  try {
    ;[posts, tags] = await Promise.all([
      fetchPublishedPosts(POSTS_PER_PAGE + 1, (page - 1) * POSTS_PER_PAGE),
      fetchTags(),
    ])
  } catch {
    // API unreachable — show empty state
  }

  const hasNextPage = posts.length > POSTS_PER_PAGE
  const displayPosts = hasNextPage ? posts.slice(0, POSTS_PER_PAGE) : posts

  const filteredPosts = activeTag
    ? displayPosts.filter((p) =>
        p.tags.some((t) => t.slug === activeTag),
      )
    : displayPosts

  return (
    <>
      <div className="blog-header">
        <h1>Blog</h1>
        <p>
          Insights on decentralized cloud, AI agents, and the future of
          infrastructure.
        </p>
      </div>

      {tags.length > 0 && (
        <nav className="blog-tags-filter" aria-label="Filter posts by topic">
          <Link
            href="/blog"
            aria-current={!activeTag || undefined}
            className={`tag-filter-btn ${!activeTag ? 'active' : ''}`}
          >
            All
          </Link>
          {tags.map((tag) => (
            <Link
              key={tag.id}
              href={`/blog?tag=${encodeURIComponent(tag.slug)}`}
              aria-current={activeTag === tag.slug || undefined}
              className={`tag-filter-btn ${activeTag === tag.slug ? 'active' : ''}`}
            >
              {tag.name}
            </Link>
          ))}
        </nav>
      )}

      {filteredPosts.length > 0 ? (
        <div className="blog-posts-grid">
          {filteredPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <div className="blog-empty">
          <h2>No posts yet</h2>
          <p>Check back soon for updates from the Alternate Futures team.</p>
        </div>
      )}

      {(hasNextPage || page > 1) && !activeTag && (
        <nav className="blog-load-more" aria-label="Blog pages">
          {page > 1 && (
            <Link
              href={page === 2 ? '/blog' : `/blog?page=${page - 1}`}
              rel="prev"
              aria-label="Previous page of posts"
              className="blog-load-more-btn"
            >
              Previous
            </Link>
          )}
          {hasNextPage && (
            <Link
              href={`/blog?page=${page + 1}`}
              rel="next"
              aria-label="Next page of posts"
              className="blog-load-more-btn"
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  )
}
