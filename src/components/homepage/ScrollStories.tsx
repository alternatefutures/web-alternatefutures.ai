'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { values } from './content'

const problemMotion = '(min-width: 761px) and (min-height: 621px) and (prefers-reduced-motion: no-preference)'
const valuesMotion = '(min-width: 901px) and (min-height: 621px) and (prefers-reduced-motion: no-preference)'

function usePinnedScroll(query: string, paused: boolean, update: (progress: number, entered: boolean) => void, snap = false) {
  const section = useRef<HTMLElement>(null)
  const [pinned, setPinned] = useState(false)

  useEffect(() => {
    const element = section.current
    if (!element) return
    if (paused) {
      setPinned(false)
      return
    }
    const media = window.matchMedia(query)
    const root = document.documentElement
    let frame = 0

    function measure() {
      frame = 0
      if (!element || !media.matches) return
      const bounds = element.getBoundingClientRect()
      const viewport = window.innerHeight
      const travel = bounds.height - viewport
      if (travel <= 0) return
      const visible = Math.min(bounds.bottom, viewport) - Math.max(bounds.top, 0)
      update(Math.max(0, Math.min(1, -bounds.top / travel)), visible / bounds.height >= .12)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    function setMode() {
      element?.toggleAttribute('data-pinned', media.matches)
      if (snap) root.toggleAttribute('data-v4-snap-values', media.matches)
      setPinned(media.matches)
      schedule()
    }

    setMode()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    media.addEventListener('change', setMode)

    return () => {
      element.removeAttribute('data-pinned')
      if (snap) root.removeAttribute('data-v4-snap-values')
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', setMode)
      cancelAnimationFrame(frame)
    }
  }, [query, paused, snap, update])

  return { section, pinned }
}

const stories = [
  {
    publisher: 'Forbes',
    title: 'AI Costs Are Rising. Businesses Are Paying The Price.',
    url: 'https://www.forbes.com/councils/forbestechcouncil/2026/06/12/ai-costs-are-rising-businesses-are-paying-the-price/',
    date: 'June 12, 2026',
    image: '/homepage-motion/hl-forbes.webp',
    width: 1040,
    height: 376,
  },
  {
    publisher: 'Futurism',
    title: 'Electric Company Says It’s Cutting Off an Entire Town So It Can Sell All Its Power to Data Centers',
    url: 'https://futurism.com/science-energy/town-power-data-centers',
    date: 'May 14, 2026',
    image: '/homepage-motion/hl-futurism.webp',
    width: 1320,
    height: 322,
  },
  {
    publisher: 'MPR News',
    title: 'Lawsuit alleges Mayo Clinic cuts corners with AI, putting patient care and privacy at risk',
    url: 'https://www.mprnews.org/story/2026/07/09/lawsuit-alleges-mayo-clinic-cut-corners-with-ai',
    date: 'July 9, 2026',
    image: '/homepage-motion/hl-mpr.webp',
    width: 1240,
    height: 217,
  },
]

const resources = [
  ['Data', '/homepage-motion/problem-data.svg'],
  ['Capital', '/homepage-motion/problem-capital.svg'],
  ['Trade secrets', '/homepage-motion/problem-trade-secrets.svg'],
  ['Electricity', '/homepage-motion/problem-electricity.svg'],
  ['Land', '/homepage-motion/problem-land.svg'],
  ['Water', '/homepage-motion/problem-water.svg'],
]

export function ProblemStory({ paused }: { paused: boolean }) {
  const [stage, setStage] = useState(1)
  const [entered, setEntered] = useState(false)
  const pin = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const updateStage = useCallback((progress: number, isEntered: boolean) => {
    setStage(progress < .2 ? 1 : progress < .5 ? 2 : 3)
    setEntered(isEntered)
  }, [])
  const { section, pinned } = usePinnedScroll(problemMotion, paused, updateStage)

  // Tab and Shift+Tab can enter the collage before its scroll stage is visible.
  function showHeadlines() {
    if (!pinned || !section.current) return
    const bounds = section.current.getBoundingClientRect()
    const travel = bounds.height - window.innerHeight
    if (travel <= 0 || (-bounds.top >= travel * .2 && -bounds.top < travel * .5)) return
    window.scrollTo({ top: window.scrollY + bounds.top + travel * .35, behavior: 'instant' })
    updateStage(.35, true)
  }

  useEffect(() => {
    const panel = pin.current
    const heading = title.current
    if (!pinned || !panel || !heading) return
    const centerTitle = () => {
      const shift = panel.clientHeight / 2 - heading.offsetTop - heading.offsetHeight / 2
      panel.style.setProperty('--headline-shift', `${shift}px`)
    }
    const observer = new ResizeObserver(centerTitle)
    observer.observe(panel)
    observer.observe(heading)
    centerTitle()
    return () => observer.disconnect()
  }, [pinned])

  return (
    <section ref={section} className="v4-problem" id="why-us" tabIndex={-1} aria-labelledby="v4-problem" data-stage={stage} data-entered-stage={entered}>
      <div className="v4-sticky v4-shell" ref={pin}>
        <h2 id="v4-problem" ref={title}>Today’s AI is not built for <em>you</em>.</h2>
        <div className="v4-stage">
          <ul className="v4-collage" aria-label="Recent headlines" onFocus={showHeadlines}>
            {stories.map(({ publisher, title, date, url, image, width, height }) => (
              <li key={publisher}>
                <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${publisher}, ${date}: ${title} (opens in a new tab)`}>
                  <img src={image} alt={title} width={width} height={height} decoding="async" />
                </a>
              </li>
            ))}
          </ul>
          <div className="v4-problem-lines">
            <p>The race to build more powerful AI comes at a cost.</p>
            <ul className="v4-problem-resources" aria-label="Resources used to build AI">
              {resources.map(([label, src]) => (
                <li key={label}>
                  <span className="v4-resource-icon" aria-hidden="true">
                    <img src={src} alt="" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
            <p>Competing today shouldn’t cost you control tomorrow.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

const updateValueIndex = (progress: number) => Math.min(values.length - 1, Math.floor(progress * values.length))

export function CoreValues({ paused }: { paused: boolean }) {
  const [active, setActive] = useState(0)
  const updateActive = useCallback((progress: number) => {
    setActive(updateValueIndex(progress))
  }, [])
  const { section } = usePinnedScroll(valuesMotion, paused, updateActive, true)

  function selectValue(index: number, keyboard: boolean) {
    const bounds = section.current?.getBoundingClientRect()
    if (!bounds) return

    const travel = bounds.height - window.innerHeight
    window.scrollTo({
      top: window.scrollY + bounds.top + travel * (index + 0.5) / values.length,
      behavior: keyboard ? 'instant' : 'smooth',
    })
  }

  return (
    <section ref={section} className="v4-values" aria-labelledby="v4-values" data-active={active}>
      <div className="v4-sticky v4-shell">
        <div className="v4-values-intro">
          <p className="v4-label">Core values</p>
          <h2 id="v4-values">Building on solid principles.</h2>
          <ol className="v4-value-nav" aria-label="Core values">
            {values.map(({ id, label }, index) => (
              <li key={id}>
                <button type="button" aria-controls={id} aria-current={index === active ? 'step' : undefined} onClick={(event) => selectValue(index, event.detail === 0)}>
                  <span aria-hidden="true">0{index + 1}</span>{label}
                </button>
                <div className="v4-value-track" aria-hidden="true"><span /></div>
              </li>
            ))}
          </ol>
        </div>
        <div className="v4-value-cards">
          {values.map(({ id, label, lead, emphasis, body, proof }, index) => (
            <article className="v4-value-card" id={id} key={id} data-position={index < active ? 'before' : index === active ? 'current' : 'after'}>
              <p className="v4-label">0{index + 1} · {label}</p>
              <div>
                <h3>{lead}<br /><em>{emphasis}</em></h3>
                <p>{body}</p>
                <span>{proof}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
      {values.map(({ id }, index) => (
        <span className="v4-value-snap" key={id} style={{ top: `${index * 75 + 3}vh` }} aria-hidden="true" />
      ))}
    </section>
  )
}
