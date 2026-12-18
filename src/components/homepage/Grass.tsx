'use client'

import { useEffect, useRef } from 'react'
import { mountGrass } from './grass-strip'

export default function Grass() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = host.current
    if (!element) return
    const grass = mountGrass(element, { haze: '#E4ECE8', density: .74 })
    return () => grass.destroy()
  }, [])

  return <div ref={host} className="v4-grass" data-plant="Festuca roemeri" aria-hidden="true" />
}
