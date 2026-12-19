import { marked } from 'marked'

const website = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.alternatefutures.ai'
const localOrigins = new Set([
  new URL(website).origin,
  'https://www.alternatefutures.ai',
  'https://alternatefutures.ai',
])

// Resolve the canonical host and its www alias to a same-origin path so
// readers don't contact an image host simply by opening a post.
export function articleImage(source: string | null): string | null {
  if (!source) return null
  try {
    const url = new URL(source, website)
    if (!localOrigins.has(url.origin) || url.pathname.startsWith('//')) return null
    return url.pathname + url.search + url.hash
  } catch {
    return null
  }
}

export interface ArticleHeading {
  id: string
  label: string
}

function headingLabel(text: string) {
  const entities: Record<string, string> = {
    '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'",
  }
  return text.replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39);/g, entity => entities[entity])
    .trim()
}

export function renderArticle(markdown: string, onSection?: (heading: ArticleHeading) => void) {
  const renderer = new marked.Renderer()
  const link = renderer.link.bind(renderer)
  const image = renderer.image.bind(renderer)
  const heading = renderer.heading.bind(renderer)
  const code = renderer.code.bind(renderer)
  const table = renderer.table.bind(renderer)
  const paragraph = renderer.paragraph.bind(renderer)
  const blockquote = renderer.blockquote.bind(renderer)

  // Use the same slugger for navigation and content, including repeated headings.
  let firstHeading = true
  renderer.heading = (text, level, raw, slugger) => {
    if (firstHeading) {
      for (const id of ['main-content', 'subscribe', 'newsletter-title', 'newsletter-description',
        'newsletter-note', 'newsletter-error', 'af-post-title', 'af-post-contents', 'af-post-more-title']) {
        slugger.slug(id)
      }
      firstHeading = false
    }
    if (level > 2) return heading(text, level, raw, slugger)
    const label = headingLabel(text)
    const id = slugger.slug(raw, { dryrun: true })
    if (label) onSection?.({ id: id || slugger.slug('section', { dryrun: true }), label })
    return heading(text, 2, id ? raw : 'section', slugger).replace('<h2 ', '<h2 tabindex="-1" ')
  }

  let codeNumber = 0
  let tableNumber = 0
  renderer.code = (text, language, escaped) =>
    code(text, language, escaped).replace('<pre>', `<pre tabindex="0" role="region" aria-label="Code example ${++codeNumber}">`)

  renderer.table = (head, body) =>
    `<div class="af-post-table" tabindex="0" role="region" aria-label="Article table ${++tableNumber}">${table(head, body)}</div>`

  // A standalone Markdown image may have an explicit, already escaped title.
  renderer.paragraph = text => {
    const figure = text.match(/^<img [^>]* title="([^"]+)">$/)
    return figure
      ? `<figure>${text}<figcaption>${figure[1]}</figcaption></figure>\n`
      : paragraph(text)
  }

  renderer.blockquote = body => {
    const quote = body.match(/^<p>([^<]+(?:”|&quot;)) — ([^<]+)<\/p>\s*$/)
    return quote
      ? blockquote(`<p>${quote[1]}</p><cite>${quote[2]}</cite>`)
      : blockquote(body)
  }

  renderer.link = (href, title, text) => {
    if (!href) return text
    try {
      const url = new URL(href, website)
      if (['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol)) {
        return link(href.replace(/&/g, '&amp;'), title, text)
      }
    } catch {
      // Keep the text when the link isn't a usable URL.
    }
    return text
  }
  renderer.image = (src, title, alt) => {
    const local = articleImage(src)
    if (local) return image(local.replace(/&/g, '&amp;'), title, alt)
    // Readers can still opt to follow a linked external illustration.
    return alt ? renderer.link(src, title, alt) : ''
  }
  // The editor publishes Markdown. Do not execute embedded HTML or widgets.
  renderer.html = html => /^<br\s*\/?\s*>$/i.test(html) ? '<br>' : ''

  return marked.parse(markdown, { renderer })
}
