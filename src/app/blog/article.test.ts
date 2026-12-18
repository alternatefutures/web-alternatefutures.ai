import { describe, expect, it } from 'vitest'
import { articleImage, renderArticle } from './article'

describe('public blog', () => {
  it('keeps local illustrations and Markdown formatting with a single page title', () => {
    expect(articleImage('https://alternatefutures.ai/images/a.png')).toBe('/images/a.png')
    const html = renderArticle('# Introduction\n\n**Here** is a [guide](/products).\n\n![Diagram](/images/a.png)')
    expect(html).toContain('<h2 id="introduction">Introduction</h2>')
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
})
