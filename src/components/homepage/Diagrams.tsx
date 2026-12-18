import { useEffect, useRef, type CSSProperties } from 'react'
import { stateRows } from './content'

const workloads = [
  ['Web & applications', 'Traditional workloads'],
  ['AI agents & swarms', 'Agentic workloads'],
]

const providers = [
  ['Distributed clouds (DePIN)', 'Decentralized capacity'],
  ['Compute partners & hyperscalers', 'Third-party capacity'],
  ['AF Pods (Compute Hubs)', 'Shared or dedicated capacity, it’s your choice'],
  ['Storage providers', 'Distributed storage'],
  ['Power storage', 'Photovoltaic cells, solar, geothermal, anaerobic digesters, wind'],
]

// Coordinates are local to the two connector bands in the 720px Figma diagram.
// Each starting distance places its pulse at the same spot as the poster frame.
const incoming = [
  { image: '/homepage-motion/platform-join-left.svg', x: 169.2, progress: .489 },
  { image: '/homepage-motion/platform-join-right.svg', x: 550.8, progress: .497 },
]

const outgoing = [
  { image: '/homepage-motion/platform-branch-far-left.svg', x: 65.1, progress: .719 },
  { image: '/homepage-motion/platform-branch-left.svg', x: 212.5, progress: .102 },
  { image: '/homepage-motion/platform-branch-center.svg', x: 360, progress: .806 },
  { image: '/homepage-motion/platform-branch-right.svg', x: 507.5, progress: .933 },
  { image: '/homepage-motion/platform-branch-far-right.svg', x: 654.9, progress: .719 },
]

function Pulse({ path, duration, progress }: { path: string; duration: number; progress: number }) {
  return (
    <g
      className="v4-diagram-pulse"
      style={{
        offsetPath: `path("${path}")`,
        offsetDistance: `${progress * 100}%`,
        animationDuration: `${duration}s`,
        animationDelay: `${-duration * progress}s`,
      }}
    >
      <image href="/homepage-motion/platform-pulse.svg" x="-6.5" y="-6.5" width="13" height="13" />
    </g>
  )
}

export function PlatformDiagram() {
  const diagram = useRef<HTMLElement>(null)

  useEffect(() => {
    const figure = diagram.current
    if (!figure) return
    const view = new IntersectionObserver(([entry]) => figure.toggleAttribute('data-diagram-visible', entry.isIntersecting))
    view.observe(figure)
    return () => view.disconnect()
  }, [])

  return (
    <figure className="v4-diagram" ref={diagram} aria-label="Alternate Clouds deployment architecture">
      <ul className="v4-diagram-inputs">
        {workloads.map(([title, description]) => (
          <li key={title}><strong>{title}</strong><small>{description}</small></li>
        ))}
      </ul>
      <svg className="v4-diagram-join" viewBox="0 0 720 44" preserveAspectRatio="none" aria-hidden="true">
        {incoming.map(({ image, x }) => (
          <image key={image} href={image} x={Math.min(x, 360) - 1} y=".5" width="192.8" height="44" />
        ))}
        {incoming.map(({ x, progress }) => (
          <Pulse key={x} path={`M${x} .5 V22.5 H360 V44.5`} duration={2.4} progress={progress} />
        ))}
      </svg>
      <div className="v4-diagram-cloud">
        <p>Alternate Clouds</p>
        <strong>Unified CLI &amp; API</strong>
        <div>
          <strong>Deterministic execution engine</strong>
          <small>Code-defined operations · No agentic trial-and-error</small>
        </div>
        <strong>Native provider integrations</strong>
      </div>
      <div className="v4-diagram-branches">
        <svg viewBox="0 0 720 80" preserveAspectRatio="none" aria-hidden="true">
          {outgoing.map(({ image, x }) => (
            <g key={image}>
              <image href={image} x={Math.min(x, 360) - 1} y=".1" width={Math.abs(x - 360) + 2} height="78" />
              <image href="/homepage-motion/platform-arrow.svg" x={x - 6} y="70" width="12" height="10" />
            </g>
          ))}
          {outgoing.map(({ x, progress }) => (
            <Pulse key={x} path={`M360 .1 V48.1 H${x} V78.1`} duration={3.2} progress={progress} />
          ))}
        </svg>
        <small>No per-provider MCP servers</small>
      </div>
      <ul className="v4-diagram-outputs">
        {providers.map(([title, description]) => (
          <li key={title}><strong>{title}</strong><small>{description}</small></li>
        ))}
      </ul>
      <figcaption>Distributed infrastructure network</figcaption>
    </figure>
  )
}

const highCounts = ['OH', 'MI', 'GA', 'NJ']
const statewidePauses = ['NY', 'OR']
const noActiveMeasure = ['AK', 'HI', 'WV', 'WY']

const tiles = (() => {
  let seed = 3
  return stateRows.flatMap((row, rowIndex) => row.split(' ').flatMap((state, columnIndex) => {
    if (state === '--') return []
    seed = (seed * 9301 + 49297) % 233280
    const fraction = seed / 233280
    const delay = highCounts.includes(state) ? 1.6 + fraction * .3 : fraction * 1.4
    return [{ state, rowIndex, columnIndex, delay }]
  }))
})()

export function StateMap() {
  return (
    <figure className="v4-map" data-reveal aria-label="US data center bans and moratoriums by state">
      <div className="v4-map-grid" aria-hidden="true">
        {tiles.map(({ state, rowIndex, columnIndex, delay }) => {
          const tier = highCounts.includes(state) ? 'high'
            : statewidePauses.includes(state) ? 'pause'
            : noActiveMeasure.includes(state) ? 'inactive' : 'active'

          return (
            <span
              className="v4-map-state"
              data-tier={tier}
              key={state}
              style={{
                gridRow: rowIndex + 1,
                gridColumn: columnIndex + 1,
                '--delay': `${delay.toFixed(2)}s`,
              } as CSSProperties}
            >
              {state}
            </span>
          )
        })}
      </div>
      <figcaption>
        <span data-tier="high">Most local measures: Ohio 103, Michigan 103, Georgia 71, New Jersey 69</span>
        <span data-tier="pause">Statewide permit pause: New York, Oregon</span>
        <span data-tier="inactive">No active measures: Alaska, Hawaii, West Virginia, Wyoming</span>
        <span data-tier="active">Active measures in all other states</span>
      </figcaption>
    </figure>
  )
}
