import React from 'react'
import Image from 'next/image'

interface HeaderProps {
  activePage?: string
  subPage?: string
  announcement?: React.ReactNode
}

const Header: React.FC<HeaderProps> = ({ activePage, subPage, announcement }) => {
  return (
    <>
      <nav aria-label="Skip links"><a href="#main-content" className="skip-link">Skip to main content</a></nav>
      {announcement && <aside aria-label="Product announcement">{announcement}</aside>}
      <header className="header">
        <div className="header-content">
          <a href="/" className="logo" aria-label="Alternate Futures home">
            <Image src="/assets/logo.svg" alt="Alternate Futures" width={72} height={58} priority />
          </a>
          <nav className="nav" aria-label="Main">
            <div className="nav-links">
              <div className="nav-column">
                <a href="/products" aria-current={activePage === 'products' || undefined} className={`nav-link ${activePage === 'products' ? 'active' : ''}`}>Products</a>
                {subPage && activePage === 'products' && (
                  <div className="sub-nav-content">
                    <span className="sub-nav-line"></span>
                    <span className="sub-nav-text">{subPage}</span>
                  </div>
                )}
              </div>
              <div className="nav-column">
                <a href="/consulting" aria-current={activePage === 'consulting' || undefined} className={`nav-link ${activePage === 'consulting' ? 'active' : ''}`}>Consulting</a>
                {subPage && activePage === 'consulting' && (
                  <div className="sub-nav-content">
                    <span className="sub-nav-line"></span>
                    <span className="sub-nav-text">{subPage}</span>
                  </div>
                )}
              </div>
              <div className="nav-column">
                <a href="/blog" aria-current={activePage === 'blog' || undefined} className={`nav-link ${activePage === 'blog' ? 'active' : ''}`}>Blog</a>
              </div>
              <div className="nav-column">
                <a href="https://education.alternatefutures.ai" className="nav-link">Education</a>
              </div>
              <div className="nav-column">
                <a href="https://docs.alternatefutures.ai" className="nav-link" target="_blank" rel="noopener noreferrer" aria-label="Docs (opens in a new tab)">Docs</a>
              </div>
            </div>
          </nav>
        </div>
      </header>
    </>
  )
}

export default Header
