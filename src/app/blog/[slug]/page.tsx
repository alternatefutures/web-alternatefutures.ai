import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { fetchPostBySlug, fetchPublishedPosts, type BlogPost } from '@/lib/public-blog'
import { renderArticle, type ArticleHeading } from '../article'
import { captionFor, coverFor, StoryCard } from '../Editorial'
import Newsletter from '../Newsletter'
import { publicationName } from '../publication'
import CopyPostLink from './CopyPostLink'
import '../post.css'

interface PostPageProps {
  params: Promise<{ slug: string }>
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.alternatefutures.ai'
const pacificDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', month: 'long', day: 'numeric', year: 'numeric',
})
const pacificTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', hour12: true,
})

function articleUrl(post: BlogPost) {
  return new URL(`/blog/${encodeURIComponent(post.slug)}`, siteUrl).href
}

function authorUrl(post: BlogPost) {
  return `/blog?author=${encodeURIComponent(post.authorName)}`
}

function tagUrl(slug: string) {
  return `/blog?tag=${encodeURIComponent(slug)}`
}

function readingMinutes(post: BlogPost) {
  if (post.readingTimeMin && post.readingTimeMin > 0) return post.readingTimeMin
  const words = post.content.trim().split(/\s+/).length
  return Math.max(1, Math.ceil(words / 200))
}

function revisionDate(post: BlogPost) {
  // Editing before a scheduled publication isn't a revision to the public article.
  return post.publishedAt && Date.parse(post.updatedAt) > Date.parse(post.publishedAt)
    ? post.updatedAt
    : undefined
}

export async function generateStaticParams() {
  const posts = await fetchPublishedPosts(100, 0)
  return posts.filter(post => post.status === 'PUBLISHED').map(post => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await fetchPostBySlug(slug)
  if (!post || post.status !== 'PUBLISHED') return { title: 'Post Not Found', robots: { index: false } }

  const title = post.seoTitle || post.title
  const description = post.seoDescription || post.excerpt || ''
  const url = articleUrl(post)
  const images = [{ url: coverFor(post), alt: captionFor(post) || post.title }]

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      siteName: publicationName,
      description,
      type: 'article',
      publishedTime: post.publishedAt || undefined,
      modifiedTime: revisionDate(post),
      authors: post.authorName ? [post.authorName] : undefined,
      tags: post.tags.map(tag => tag.name),
      images,
      url,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

function Tags({ post }: { post: BlogPost }) {
  if (!post.tags.length) return null
  return (
    <div className="af-blog-chips">
      {post.tags.map(tag => <a key={tag.id} href={tagUrl(tag.slug)} rel="tag">{tag.name}</a>)}
    </div>
  )
}

function Avatar({ name }: { name: string }) {
  const words = name.trim().split(/\s+/)
  const initials = /^Alternate Futures( Team)?$/i.test(name)
    ? 'AF'
    : (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase()
  return <span className="af-post-avatar" aria-hidden="true">{initials}</span>
}

function Byline({ post }: { post: BlogPost }) {
  const author = post.authorName || 'Alternate Futures'
  const published = new Date(post.publishedAt || post.createdAt)
  const url = articleUrl(post)
  const encoded = encodeURIComponent(url)
  return (
    <div className="af-post-byline">
      <div className="af-post-by">
        <Avatar name={author} />
        {post.authorName
          ? <a href={authorUrl(post)} rel="author">By {author}</a>
          : <span>By {author}</span>}
      </div>
      <div className="af-post-info">
        <p>
          {Number.isFinite(published.getTime()) && (
            <>
              <time dateTime={published.toISOString()}>
                {pacificDate.format(published)} · {pacificTime.format(published)} PT
              </time>
              {' · '}
            </>
          )}
          {readingMinutes(post)} min read
        </p>
        <div className="af-post-share" role="group" aria-label="Share this post">
          <span>Share:</span>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`}
            aria-label="Share on LinkedIn (opens in a new tab)"
            target="_blank"
            rel="noopener noreferrer"
          >LinkedIn</a>
          <span aria-hidden="true">·</span>
          <a
            href={`https://x.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encoded}`}
            aria-label="Share on X (opens in a new tab)"
            target="_blank"
            rel="noopener noreferrer"
          >X</a>
          <span aria-hidden="true">·</span>
          <CopyPostLink url={url} />
        </div>
      </div>
    </div>
  )
}

function KeepReading({ post, posts }: { post: BlogPost, posts: BlogPost[] }) {
  const topics = new Set(post.tags.map(tag => tag.slug))
  const matches = (story: BlogPost) => story.tags.some(tag => topics.has(tag.slug))
  const suggested = posts
    .filter(story => story.status === 'PUBLISHED' && story.slug !== post.slug && story.id !== post.id)
    .sort((a, b) => Number(matches(b)) - Number(matches(a)))
    .slice(0, 3)

  if (!suggested.length) return null

  return (
    <section className="af-post-more" aria-labelledby="af-post-more-title">
      <h2 id="af-post-more-title">Keep reading</h2>
      <div className="af-blog-cards">
        {suggested.map(story => <StoryCard key={story.id} post={story} />)}
      </div>
    </section>
  )
}

export default async function BlogPostPage({ params }: PostPageProps) {
  const { slug } = await params
  const [post, posts] = await Promise.all([fetchPostBySlug(slug), fetchPublishedPosts(12, 0)])
  if (!post || post.status !== 'PUBLISHED') notFound()

  const contents: ArticleHeading[] = []
  const html = renderArticle(post.content, heading => contents.push(heading))
  const cover = coverFor(post)
  const caption = captionFor(post)
  const primaryTag = post.tags[0]
  const author = post.authorName || 'Alternate Futures'
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    isPartOf: { '@type': 'Blog', name: publicationName, url: new URL('/blog', siteUrl).href },
    headline: post.title,
    description: post.seoDescription || post.excerpt || undefined,
    image: [new URL(cover, siteUrl).href],
    datePublished: post.publishedAt || undefined,
    dateModified: revisionDate(post),
    timeRequired: `PT${readingMinutes(post)}M`,
    author: {
      '@type': /^Alternate Futures( Team)?$/i.test(author) ? 'Organization' : 'Person',
      name: author,
      url: post.authorName ? new URL(authorUrl(post), siteUrl).href : siteUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Alternate Futures',
      url: siteUrl,
      logo: { '@type': 'ImageObject', url: new URL('/landing/logo.svg', siteUrl).href },
    },
    mainEntityOfPage: articleUrl(post),
  }

  return (
    <>
      <div className="af-blog-inner af-post">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
        />
        <nav className="af-post-crumbs" aria-label="Post navigation">
          <div>
            <a href="/blog">{publicationName}</a>
            {primaryTag && (
              <span className="af-crumb-topic">
                <span aria-hidden="true">/</span>
                <a href={tagUrl(primaryTag.slug)}>{primaryTag.name}</a>
              </span>
            )}
          </div>
          <a href="/blog"><span aria-hidden="true">←</span> All posts</a>
        </nav>

        <article aria-labelledby="af-post-title">
          <header className="af-post-header">
            <Tags post={post} />
            <h1 id="af-post-title">{post.title}</h1>
            {post.excerpt && <p className="af-post-deck">{post.excerpt}</p>}
            <Byline post={post} />
          </header>

          <figure className="af-post-hero">
            <img src={cover} alt="" width="1120" height="630" fetchPriority="high" />
            {caption && <figcaption>{caption}</figcaption>}
          </figure>

          <div className="af-post-body">
            <aside className="af-post-rail" aria-label="Article navigation">
              {contents.length > 0 && (
                <nav aria-labelledby="af-post-contents">
                  <h2 id="af-post-contents" className="af-post-label">In this article</h2>
                  <ol>
                    {contents.map(({ id, label }) => (
                      <li key={id}><a href={`#${encodeURIComponent(id)}`}>{label}</a></li>
                    ))}
                  </ol>
                </nav>
              )}
              {post.tags.length > 0 && (
                <div className="af-post-topics">
                  <h2 className="af-post-label">Filed under</h2>
                  <Tags post={post} />
                </div>
              )}
            </aside>
            <div className="af-post-prose" dangerouslySetInnerHTML={{ __html: html }} />
          </div>

          <footer className="af-post-end">
            {post.tags.length > 0 && (
              <div className="af-post-filed">
                <h2 className="af-post-label">Filed under</h2>
                <Tags post={post} />
              </div>
            )}
            {post.authorName && (
              <section className="af-post-author" aria-label="About the author">
                <Avatar name={author} />
                <div>
                  <h2>{author}</h2>
                  <a href={authorUrl(post)}>More from {author} <span aria-hidden="true">→</span></a>
                </div>
              </section>
            )}
          </footer>
        </article>
        <KeepReading post={post} posts={posts} />
      </div>
      <Newsletter />
    </>
  )
}
