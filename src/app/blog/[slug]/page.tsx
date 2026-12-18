import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { articleImage, renderArticle } from '../article'
import { fetchPostBySlug, fetchPublishedPosts } from '@/lib/blog-api'

interface PostPageProps {
  params: Promise<{ slug: string }>
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export async function generateStaticParams() {
  try {
    const posts = await fetchPublishedPosts(100, 0)
    return posts.map((post) => ({ slug: post.slug }))
  } catch {
    return []
  }
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await fetchPostBySlug(slug)

  if (!post) {
    return { title: 'Post Not Found' }
  }

  const title = post.seoTitle || post.title
  const cover = articleImage(post.coverImage)
  const description = post.seoDescription || post.excerpt || ''
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.alternatefutures.ai'
  const postUrl = `${siteUrl}/blog/${post.slug}`

  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: post.publishedAt || undefined,
      authors: post.authorName ? [post.authorName] : undefined,
      tags: post.tags.map((t) => t.name),
      images: cover
        ? [{ url: cover, width: 1200, height: 630 }]
        : undefined,
      url: postUrl,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: cover ? [cover] : undefined,
    },
  }
}

export default async function BlogPostPage({ params }: PostPageProps) {
  const { slug } = await params
  const post = await fetchPostBySlug(slug)

  if (!post) {
    notFound()
  }

  const htmlContent = renderArticle(post.content)
  const cover = articleImage(post.coverImage)
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.alternatefutures.ai'
  const postUrl = `${siteUrl}/blog/${post.slug}`
  const shareText = encodeURIComponent(post.title)
  const shareUrl = encodeURIComponent(postUrl)

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.seoDescription || post.excerpt || undefined,
    image: cover ? [new URL(cover, siteUrl).href] : undefined,
    datePublished: post.publishedAt || undefined,
    author: post.authorName
      ? { '@type': 'Person', name: post.authorName }
      : { '@type': 'Organization', name: 'Alternate Futures' },
    publisher: {
      '@type': 'Organization',
      name: 'Alternate Futures',
      url: siteUrl,
      logo: { '@type': 'ImageObject', url: `${siteUrl}/landing/logo.svg` },
    },
    mainEntityOfPage: postUrl,
  }

  return (
    <article className="blog-post-detail">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c'),
        }}
      />
      <Link href="/blog" className="blog-post-back">
        <span aria-hidden="true">←</span> Back to Blog
      </Link>

      {cover && (
        <img
          src={cover}
          alt=""
          className="blog-post-cover"
        />
      )}

      {post.tags.length > 0 && (
        <div className="blog-post-tags">
          {post.tags.map((tag) => (
            <Link
              key={tag.id}
              href={`/blog?tag=${encodeURIComponent(tag.slug)}`}
              className="blog-tag-chip"
            >
              {tag.name}
            </Link>
          ))}
        </div>
      )}

      <h1 className="blog-post-title">{post.title}</h1>

      <div className="blog-post-meta">
        {post.authorName && (
          <span className="blog-post-author">{post.authorName}</span>
        )}
        <span>{formatDate(post.publishedAt)}</span>
        {post.readingTimeMin && <span>{post.readingTimeMin} min read</span>}
      </div>

      <div
        className="blog-post-content"
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />

      <nav className="blog-post-share" aria-labelledby="post-share-title">
        <h2 id="post-share-title">Share this post</h2>
        <div className="blog-post-share-links">
          <a
            href={`https://x.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
            aria-label="Share on X / Twitter (opens in a new tab)"
            target="_blank"
            rel="noopener noreferrer"
            className="blog-share-btn"
          >
            X / Twitter
          </a>
          <a
            href={`https://bsky.app/intent/compose?text=${shareText}%20${shareUrl}`}
            aria-label="Share on Bluesky (opens in a new tab)"
            target="_blank"
            rel="noopener noreferrer"
            className="blog-share-btn"
          >
            Bluesky
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
            aria-label="Share on LinkedIn (opens in a new tab)"
            target="_blank"
            rel="noopener noreferrer"
            className="blog-share-btn"
          >
            LinkedIn
          </a>
        </div>
      </nav>
    </article>
  )
}
