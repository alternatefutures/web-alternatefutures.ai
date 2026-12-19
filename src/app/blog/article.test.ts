import { describe, expect, it } from 'vitest'
import { articleImage, renderArticle } from './article'

describe('public blog', () => {
  it('keeps local illustrations and Markdown formatting with a single page title', () => {
    expect(articleImage('https://alternatefutures.ai/images/a.png')).toBe('/images/a.png')
    const html = renderArticle('# Introduction\n\n**Here** is a [guide](/products).\n\n![Diagram](/images/a.png)')
    expect(html).toContain('<h2 tabindex="-1" id="introduction">Introduction</h2>')
    expect(html).toContain('<strong>Here</strong>')
    expect(html).toContain('<a href="/products">guide</a>')
    expect(html).toContain('<img src="/images/a.png" alt="Diagram">')
  })

  it('keeps an externally hosted illustration available only on request', () => {
    expect(articleImage('//cdn.example.org/a.png')).toBeNull()
    expect(articleImage('https://alternatefutures.ai//cdn.example.org/a.png')).toBeNull()
    const html = renderArticle('![Chart](https://cdn.example.org/chart.png)\n\n<img src="https://cdn.example.org/visitor.gif">')
    expect(html).toContain('<a href="https://cdn.example.org/chart.png">Chart</a>')
    expect(html).not.toContain('<img')
  })

  it('links the contents to heading IDs without repeating subtitles or code', () => {
    const contents: { label: string, id: string }[] = []
    const html = renderArticle(
      '## One\n\n### Subtitle\n\n## One\n\n## **Tools** & [tips](/docs)\n\n~~~bash\n## command\n~~~',
      section => contents.push(section),
    )
    expect(contents.map(section => section.label)).toEqual(['One', 'One', 'Tools & tips'])
    expect(new Set(contents.map(section => section.id)).size).toBe(contents.length)
    for (const { id } of contents) expect(html).toContain(`<h2 tabindex="-1" id="${id}">`)
    expect(html).toContain('<pre tabindex="0" role="region"')
  })

  it('formats an authored caption and quote attribution without accepting raw markup', () => {
    const html = renderArticle('![Servers](/a.png "Rack <one>")\n\n> “A line.” — The team')
    expect(html).toContain('<figcaption>Rack &lt;one&gt;</figcaption>')
    expect(html).toContain('<cite>The team</cite>')
  })

  it('gives each scrollable code region a distinct name', () => {
    const html = renderArticle('~~~js\na\n~~~\n\n~~~js\nb\n~~~')
    expect(html).toContain('aria-label="Code example 1"')
    expect(html).toContain('aria-label="Code example 2"')
  })

  it('keeps skip and newsletter destinations distinct from article sections', () => {
    const html = renderArticle('## Main content\n\n## Subscribe')
    expect(html).toContain('id="main-content-1"')
    expect(html).toContain('id="subscribe-1"')
  })
})
