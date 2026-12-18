import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { stateRows } from './content'

const workloads = [
  ['Web & applications', 'Traditional workloads'],
  ['AI agents & swarms', 'Agentic workloads'],
]

const providers = [
  ['Distributed clouds (DePIN)', 'Decentralized capacity'],
  ['Compute partners & hyperscalers', 'Third-party capacity'],
  ['AF Pods (Compute Hubs)', 'Shared or dedicated capacity'],
  ['Storage providers', 'Distributed storage'],
  ['Power storage', 'Solar, geothermal, wind and other sources'],
]

type Connector = { path: string; output: boolean }

export function PlatformDiagram() {
  const diagram = useRef<HTMLElement>(null)
  const inputs = useRef<HTMLUListElement>(null)
  const cloud = useRef<HTMLDivElement>(null)
  const outputs = useRef<HTMLUListElement>(null)
  const arrowId = useId()
  const [connectors, setConnectors] = useState<Connector[]>([])

  useEffect(() => {
    const figure = diagram.current
    const inputList = inputs.current
    const center = cloud.current
    const outputList = outputs.current
    if (!figure || !inputList || !center || !outputList) return

    function layout() {
      if (!figure || !inputList || !center || !outputList) return
      const origin = figure.getBoundingClientRect()
      if (!origin.width) return
      const relative = (element: Element) => {
        const bounds = element.getBoundingClientRect()
        return { x: bounds.left - origin.left + bounds.width / 2, top: bounds.top - origin.top, bottom: bounds.bottom - origin.top }
      }

      const target = relative(center)
      const incoming = Array.from(inputList.children, (node) => {
        const from = relative(node)
        return { path: `M${from.x} ${from.bottom} V${(from.bottom + target.top) / 2} H${target.x} V${target.top}`, output: false }
      })
      const destinations = window.matchMedia('(max-width: 620px)').matches ? [outputList] : Array.from(outputList.children)
      const outgoing = destinations.map((node) => {
        const to = relative(node)
        return { path: `M${target.x} ${target.bottom} V${(to.top + target.bottom) / 2} H${to.x} V${to.top - 3}`, output: true }
      })

      setConnectors([...incoming, ...outgoing])
    }

    const size = new ResizeObserver(layout)
    for (const element of [figure, inputList, center, outputList]) size.observe(element)
    const view = new IntersectionObserver(([entry]) => figure.toggleAttribute('data-diagram-visible', entry.isIntersecting))
    view.observe(figure)
    layout()
    return () => {
      size.disconnect()
      view.disconnect()
    }
  }, [])

  return (
    <figure className="v4-diagram" ref={diagram} data-connected={connectors.length > 0} aria-label="Alternate Clouds deployment architecture">
      <ul className="v4-diagram-inputs" ref={inputs}>
        {workloads.map(([title, description]) => (
          <li key={title}><strong>{title}</strong><small>{description}</small></li>
        ))}
      </ul>
      <div className="v4-diagram-join" aria-hidden="true" />
      <div className="v4-diagram-cloud" ref={cloud}>
        <p className="v4-label">Alternate Clouds</p>
        <strong>Unified CLI &amp; API</strong>
        <div>
          <strong>Deterministic execution engine</strong>
          <small>Code-defined operations</small>
        </div>
        <strong>Native provider integrations</strong>
      </div>
      <div className="v4-diagram-branches" aria-hidden="true" />
      <ul className="v4-diagram-outputs" ref={outputs}>
        {providers.map(([title, description]) => (
          <li key={title}><strong>{title}</strong><small>{description}</small></li>
        ))}
      </ul>
      {connectors.length > 0 && (
        <svg className="v4-diagram-lines" aria-hidden="true">
          <defs>
            <marker id={arrowId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0L8 4L0 8Z" fill="currentColor" />
            </marker>
          </defs>
          {connectors.map(({ path, output }, index) => (
            <g key={index}>
              <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" markerEnd={output ? `url(#${arrowId})` : undefined} />
              <circle
                className="v4-diagram-pulse"
                r="3"
                fill="currentColor"
                style={{
                  offsetPath: `path("${path}")`,
                  animationDuration: output ? '3.2s' : '2.4s',
                  animationDelay: `${index * -.53}s`,
                }}
              />
            </g>
          ))}
        </svg>
      )}
      <figcaption className="v4-label">Distributed infrastructure network</figcaption>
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
      </figcaption>
    </figure>
  )
}
