'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import RequestAccessModal from '@/components/RequestAccessModal'
import { docsUrl, educationUrl } from './content'

const navigation = [
  ['Why us', '#why-us'],
  ["Who it's for", '#who-its-for'],
  ['Products', '#products'],
  ['Education', educationUrl],
  ['Blog', '/blog'],
  ['Docs', docsUrl],
]

const contacts = [
  ['Email', 'system@alternatefutures.ai', 'mailto:system@alternatefutures.ai'],
  ['Documentation', 'docs.alternatefutures.ai', docsUrl],
  ['CLI on npm', '@alternatefutures/cli', 'https://www.npmjs.com/package/@alternatefutures/cli'],
  ['SDK on npm', '@alternatefutures/sdk', 'https://www.npmjs.com/package/@alternatefutures/sdk'],
  ['GitHub', 'github.com/alternatefutures', 'https://github.com/alternatefutures'],
]

export function SiteHeader({ blog = false, onDemo }: { blog?: boolean, onDemo: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menu = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const desktop = window.matchMedia('(min-width: 900px)')
    const close = () => setMenuOpen(false)
    const dismiss = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) close()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      close()
      menu.current?.focus()
    }
    desktop.addEventListener('change', close)
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      desktop.removeEventListener('change', close)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [menuOpen])

  function openDemo() {
    if (menuOpen) {
      // The dialog should return focus to a visible control when it closes.
      menu.current?.focus()
      setMenuOpen(false)
    }
    onDemo()
  }

  return (
    <>
      <div role="navigation" aria-label="Skip links"><a className="v4-skip" href="#main-content">Skip to content</a></div>
      <header className="v4-header" ref={header}>
        <div className="v4-shell v4-header-row">
          <Link className="v4-wordmark v4-header-brand" href="/">
            <img src="/assets/logo.svg" alt="" width="35" height="32" />
            Alternate Futures
          </Link>
          <button ref={menu} className="v4-menu" type="button" aria-controls="v4-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? 'Close' : 'Menu'}
          </button>
          <nav
            id="v4-navigation"
            aria-label="Main navigation"
            data-open={menuOpen}
          >
            {navigation.map(([label, href]) => href.startsWith('#')
              ? <a key={href} href={blog ? '/' + href : href} onClick={() => setMenuOpen(false)}>{label}</a>
              : <a key={href} href={href} aria-current={blog && href === '/blog' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{label}</a>)}
            <button className="v4-button v4-button-small" type="button" aria-haspopup="dialog" onClick={openDemo}>Book a demo</button>
          </nav>
        </div>
      </header>
    </>
  )
}

export function BlogHeader() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="v4-page"><SiteHeader blog onDemo={() => setOpen(true)} /></div>
      <RequestAccessModal isOpen={open} onClose={() => setOpen(false)} source="get-in-touch" />
    </>
  )
}

export function SiteFooter() {
  return (
    <footer className="v4-footer">
      <div className="v4-shell">
        <div className="v4-footer-main">
          <div>
            <h2>Connect with us</h2>
            <p>Questions, partnerships or a demo. We’d like to hear from you.</p>
          </div>
          <dl>
            {contacts.map(([label, name, href]) => (
              <div key={label}><dt className="v4-label">{label}</dt><dd><a href={href}>{name}</a></dd></div>
            ))}
          </dl>
        </div>
        <div className="v4-footer-base">
          <Link className="v4-wordmark" href="/">Alternate Futures</Link>
          <div>
            <Link href="/consulting">Consulting</Link>
            <a href="/privacy">Privacy Policy</a>
            <a href="/privacy#privacy-choices">Privacy choices</a>
            <a href="/terms">Terms of Service</a>
            <a href="/accessibility">Accessibility</a>
            <small>© 2026 Alternate Futures</small>
          </div>
        </div>
      </div>
    </footer>
  )
}
