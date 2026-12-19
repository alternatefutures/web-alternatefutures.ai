import type { Metadata } from 'next'
import { publicPosts, publicTags, type BlogPost, type BlogTag } from '@/lib/public-blog'
import { captionFor, coverFor, dateFor, Kicker, PostMeta, PublicationTitle, StoryCard } from './Editorial'
import { publicationDescription as description, publicationName, searchLabel } from './publication'
import MoreTags from './MoreTags'
import Newsletter from './Newsletter'
import SearchResults from './SearchResults'
import { QUERY_LIMIT } from './search'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
const pageSize = 11
const readableDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'America/Los_Angeles' })
const labels: Record<string, string> = { update: 'Updates', 'press-release': 'Press Releases', product: 'Products', tutorial: 'Tutorials' }

async function readParams(props: Props) {
  return Object.fromEntries(Object.entries(await props.searchParams).map(([key, value]) =>
    [key, (Array.isArray(value) ? value[0] : value)?.slice(0, QUERY_LIMIT)]))
}

function href(page: number, tag?: string) {
  const params = new URLSearchParams()
  if (tag) params.set('tag', tag)
  if (page > 1) params.set('page', String(page))
  return params.size ? '/blog?' + params : '/blog'
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await readParams(props)
  const filtered = Boolean(params.tag || params.author || params.q !== undefined)
  const page = Math.max(1, parseInt(params.page || '', 10) || 1)
  const title = filtered ? 'Browse ' + publicationName : page > 1 ? publicationName + ' — Page ' + page : publicationName
  const canonical = filtered ? '/blog' : href(page)
  return {
    title, description,
    alternates: { canonical, types: { 'application/rss+xml': '/blog/rss.xml' } },
    robots: filtered ? { index: false, follow: true } : undefined,
    openGraph: { title, description, siteName: publicationName, url: canonical, type: 'website' },
    twitter: { title, description, card: 'summary_large_image' },
  }
}

function Masthead({ tags, active }: { tags: BlogTag[], active?: string }) {
  return (
    <header className="af-masthead">
      <div className="af-masthead-row">
        <div><PublicationTitle /><p>{description}</p></div>
        <div className="af-issue-date">
          <span>{readableDate.format(new Date())}</span>
          <a href="#subscribe">Subscribe →</a>
        </div>
      </div>
      <div className="af-masthead-tools">
        <nav aria-label="Post topics">
          <a href="/blog" aria-current={!active ? 'page' : undefined}>All</a>
          {tags.slice(0, 6).map(tag => (
            <a key={tag.slug} href={href(1, tag.slug)} aria-current={active === tag.slug ? 'page' : undefined}>
              {labels[tag.slug] || tag.name}
            </a>
          ))}
          {tags.length > 6 && <MoreTags tags={tags.slice(6)} active={active} />}
        </nav>
        <form action="/blog" method="get" role="search">
          <button aria-label={searchLabel} type="submit"><img src="/blog/editorial/search.svg" width={16} height={16} alt="" /></button>
          <input type="search" name="q" placeholder="Search posts" aria-label={searchLabel} maxLength={QUERY_LIMIT} />
          {active && <input type="hidden" name="tag" value={active} />}
        </form>
      </div>
    </header>
  )
}

function Lead({ post, latest }: { post: BlogPost, latest: BlogPost[] }) {
  const url = '/blog/' + post.slug
  const caption = captionFor(post)
  return (
    <div className="af-front">
      <article className="af-lead">
        <figure>
          <img src={coverFor(post)} width={736} height={460} alt="" fetchPriority="high" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
        <Kicker post={post} />
        <h2><a href={url}>{post.title}</a></h2>
        {post.excerpt && <p className="af-lead-dek">{post.excerpt}</p>}
        <PostMeta post={post} />
      </article>
      {latest.length > 0 && (
        <aside className="af-latest" aria-labelledby="latest-title">
          <h2 id="latest-title">Latest</h2>
          {latest.map(item => (
            <article key={item.id}>
              <Kicker post={item} />
              <h3><a href={'/blog/' + item.slug}>{item.title}</a></h3>
              <time dateTime={item.publishedAt || item.createdAt}>{dateFor(item)}</time>
            </article>
          ))}
        </aside>
      )}
    </div>
  )
}

function Pages({ page, pages, tag }: { page: number, pages: number, tag?: string }) {
  const first = Math.max(1, Math.min(page - 1, pages - 2))
  const choices = Array.from(new Set([1, first, first + 1, first + 2, pages])).filter(n => n <= pages)
  return (
    <nav aria-label="Post pages" className="af-paging">
      <span>{page > 1 && <a rel="prev" href={href(page - 1, tag)}>← Newer</a>}</span>
      <div>{choices.map((n, i) => (
        <span key={n}>
          {n - choices[i - 1] > 1 && '… '}
          <a href={href(n, tag)} aria-label={'Page ' + n} aria-current={n === page ? 'page' : undefined}>{n}</a>
        </span>
      ))}</div>
      <span>{page < pages && <a rel="next" href={href(page + 1, tag)}>Older posts →</a>}</span>
    </nav>
  )
}

export default async function BlogPage(props: Props) {
  const params = await readParams(props)
  const posts = await publicPosts()
  const tags = publicTags(posts)
  if (params.q !== undefined || params.author) return <SearchResults posts={posts} tags={tags} params={params} />

  const filtered = params.tag ? posts.filter(post => post.tags.some(t => t.slug === params.tag)) : posts
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const page = Math.min(pages, Math.max(1, parseInt(params.page || '', 10) || 1))
  const [lead, ...rest] = filtered.slice((page - 1) * pageSize, page * pageSize)
  const more = rest.slice(0, 6)
  const archive = rest.slice(6)
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.alternatefutures.ai'
  const schema = {
    '@context': 'https://schema.org', '@type': 'Blog', name: publicationName, description, url: site + '/blog',
    blogPost: filtered.slice((page - 1) * pageSize, page * pageSize).map(post => ({
      '@type': 'BlogPosting', headline: post.title, url: site + '/blog/' + post.slug, datePublished: post.publishedAt,
    })),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <div className="af-blog-inner">
        <Masthead tags={tags} active={params.tag} />
        {lead ? <Lead post={lead} latest={rest.slice(0, 5)} /> :
          <p className="af-no-topic">No stories here yet. <a href="/blog">See all posts</a></p>}
        {more.length > 0 && (
          <section className="af-collection" aria-labelledby="more-title">
            <h2 id="more-title">More stories</h2>
            <div className="af-blog-cards">
              {more.map(post => <StoryCard key={post.id} post={post} />)}
            </div>
          </section>
        )}
        {archive.length > 0 && (
          <section className="af-collection" aria-labelledby="archive-title">
            <h2 id="archive-title">From the archive</h2>
            <div className="af-archive">{archive.map(post => <StoryCard key={post.id} post={post} compact />)}</div>
          </section>
        )}
        {pages > 1 && <Pages page={page} pages={pages} tag={params.tag} />}
      </div>
      <Newsletter />
    </>
  )
}
