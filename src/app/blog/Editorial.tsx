import type { BlogPost } from '@/lib/blog-api'
import { articleImage } from './article'
import { publicationLines } from './publication'

export function PublicationTitle() {
  return (
    <h1 className="af-publication-title">
      <span>{publicationLines[0]}</span>{' '}<em>{publicationLines[1]}</em>
    </h1>
  )
}

const illustrations = {
  pods: 'Compute containers in a meadow at sunset.',
  tutorial: 'A laptop and notes on a sunlit desk.',
  news: 'A community meeting in a council chamber.',
  'use-cases': 'Solar panels on the roof of a city building.',
  update: 'A server rack by a sunlit window.',
  press: 'A newspaper and notebook beside a cup of coffee.',
}

function illustration(post: BlogPost): keyof typeof illustrations {
  for (const tag of post.tags) {
    if (/tutorial|how-to|engineering/.test(tag.slug)) return 'tutorial'
    if (/press/.test(tag.slug)) return 'press'
    if (/news|community|event/.test(tag.slug)) return 'news'
    if (/use-case|customer|partner/.test(tag.slug)) return 'use-cases'
    if (/update|analysis|research/.test(tag.slug)) return 'update'
    if (/product/.test(tag.slug)) return 'pods'
  }
  return 'pods'
}

export function coverFor(post: BlogPost) {
  return articleImage(post.coverImage) || '/blog/editorial/' + illustration(post) + '.png'
}

export function captionFor(post: BlogPost) {
  return articleImage(post.coverImage) ? '' : 'Illustration of ' + illustrations[illustration(post)].replace(/^./, c => c.toLowerCase())
}

const pacific = { timeZone: 'America/Los_Angeles' }
const shortDate = new Intl.DateTimeFormat('en-US', { ...pacific, month: 'short', day: 'numeric', year: 'numeric' })
const time = new Intl.DateTimeFormat('en-US', { ...pacific, hour: 'numeric', minute: '2-digit' })

export function dateFor(post: BlogPost) {
  const date = new Date(post.publishedAt || post.createdAt)
  return Number.isNaN(date.valueOf()) ? '' : shortDate.format(date) + ' · ' + time.format(date) + ' PT'
}

export function Kicker({ post }: { post: BlogPost }) {
  if (!post.tags.length) return null
  return <p className="af-kicker">{post.tags.map(t => t.name).join(' · ')}</p>
}

export function PostMeta({ post }: { post: BlogPost }) {
  return (
    <p className="af-post-meta">
      {post.authorName && <span>{post.authorName}</span>}
      <time dateTime={post.publishedAt || post.createdAt}>{dateFor(post)}</time>
      {post.readingTimeMin ? <span>{post.readingTimeMin} min read</span> : null}
    </p>
  )
}

export function StoryCard({ post, compact = false }: { post: BlogPost, compact?: boolean }) {
  return (
    <article className={compact ? 'af-story af-compact' : 'af-story'}>
      <img src={coverFor(post)} alt="" loading="lazy" width={384} height={256} />
      <div>
        <Kicker post={post} />
        <h3><a href={'/blog/' + post.slug}>{post.title}</a></h3>
        {!compact && post.excerpt && <p className="af-story-dek">{post.excerpt}</p>}
        <PostMeta post={post} />
      </div>
    </article>
  )
}
