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

export function renderArticle(markdown: string) {
  const renderer = new marked.Renderer()
  const link = renderer.link.bind(renderer)
  const image = renderer.image.bind(renderer)
  const heading = renderer.heading.bind(renderer)

  // The entry title is the page's h1. Keep authored section links intact.
  renderer.heading = (text, level, raw, slugger) =>
    heading(text, level === 1 ? 2 : level, raw, slugger)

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
