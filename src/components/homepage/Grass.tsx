'use client'

import { useEffect, useRef } from 'react'
import { mountGrass } from './grass-strip'
import { useMotionPause } from './useMotionPause'

export default function Grass({ paused }: { paused: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const control = useMotionPause(paused)

  useEffect(() => {
    const element = host.current
    if (!element) return
    const playback = control.current
    const grass = mountGrass(element, { haze: '#E4ECE8', density: .74, paused: playback.paused })
    playback.sync = () => grass.set({ paused: playback.paused })
    return () => {
      playback.sync = undefined
      grass.destroy()
    }
  }, [control])

  return <div ref={host} className="v4-grass" data-plant="Festuca roemeri" aria-hidden="true" />
}
