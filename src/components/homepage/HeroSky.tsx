'use client'

import { useEffect, useRef } from 'react'

const designHeight = 838
const cloudVisibility = 1.15
const birdSpeed = .75
const birdDelay = 5
const birdFlight = 19 / birdSpeed
const birdRest = 10
const clouds = [
  { source: '/homepage-motion/clouds-far.webp', width: 2400, speed: 15, offset: 300, reinforcement: .3 },
  { source: '/homepage-motion/clouds-near.webp', width: 2880, speed: 30, offset: 600, reinforcement: .5 },
]

function prepareCloudTile(image: HTMLImageElement, reinforcement: number): CanvasImageSource {
  const tile = document.createElement('canvas')
  tile.width = image.naturalWidth
  tile.height = image.naturalHeight
  const ctx = tile.getContext('2d', { willReadFrequently: true })
  if (!ctx) return image

  ctx.drawImage(image, 0, 0)
  const pixels = ctx.getImageData(0, 0, tile.width, tile.height)
  const { data } = pixels
  for (let index = 3; index < data.length; index += 4) {
    const alpha = data[index] / 255
    // Preserve the previous two-pass blend as the baseline for the opacity increase.
    const blended = alpha + (1 - alpha) * alpha * reinforcement
    data[index] = blended * cloudVisibility * 255
  }
  ctx.putImageData(pixels, 0, 0)
  return tile
}

export default function HeroSky() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const hero = canvas?.parentElement
    const copy = hero?.querySelector('.v4-hero-content')
    const context = canvas?.getContext('2d')
    if (!canvas || !hero || !copy || !context) return
    const surface = canvas
    const content = copy
    const ctx = context
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const layers = clouds.map((cloud) => ({ ...cloud, image: new Image(), tile: null as CanvasImageSource | null }))
    let visible = false
    let frame = 0
    let last = 0
    let elapsed = 0
    let ratio = 1
    let calm = { x: 0, y: 0, rx: 0, ry: 0 }

    function draw() {
      const { width, height } = surface
      ctx.clearRect(0, 0, width, height)
      const scale = Math.max(ratio, height / designHeight)
      for (const { tile, width: designWidth, offset, speed } of layers) {
        if (!tile) continue
        const tileWidth = designWidth * scale
        const drift = ((offset - elapsed * speed) * scale) % tileWidth
        for (let x = -((drift + tileWidth) % tileWidth); x < width; x += tileWidth) {
          ctx.drawImage(tile, x, 0, tileWidth, designHeight * scale)
        }
      }

      if (!motion.matches) {
        const flightTime = elapsed % (birdDelay + birdFlight + birdRest) - birdDelay
        const crossing = flightTime / birdFlight
        if (crossing >= 0 && crossing <= 1) {
          const x = crossing * (width + 36 * ratio) - 18 * ratio
          const y = height * (.2 - .05 * crossing) + Math.sin(crossing * Math.PI * 2) * 7 * ratio
          const lift = (2 + Math.sin(flightTime * 9 * birdSpeed) * 2) * ratio
          ctx.strokeStyle = 'rgba(43,43,65,.55)'
          ctx.lineWidth = 1.2 * ratio
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(x - 9 * ratio, y - lift)
          ctx.quadraticCurveTo(x - 4 * ratio, y - 2 * lift, x, y)
          ctx.quadraticCurveTo(x + 4 * ratio, y - 2 * lift, x + 9 * ratio, y - lift)
          ctx.stroke()
        }
      }

      if (calm.rx <= 0 || calm.ry <= 0) return
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.translate(calm.x, calm.y)
      ctx.scale(calm.rx, calm.ry)
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      gradient.addColorStop(0, 'rgba(0,0,0,.28)')
      gradient.addColorStop(.55, 'rgba(0,0,0,.18)')
      gradient.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = gradient
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }

    function resize() {
      const bounds = surface.getBoundingClientRect()
      const text = content.getBoundingClientRect()
      ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      surface.width = Math.round(bounds.width * ratio)
      surface.height = Math.round(bounds.height * ratio)
      calm = {
        x: (text.left - bounds.left + text.width / 2) * ratio,
        y: (text.top - bounds.top + text.height / 2) * ratio,
        rx: Math.min(text.width * .62, 640) * ratio,
        ry: text.height * .62 * ratio,
      }
      draw()
    }

    function animate(now: number) {
      if (!last) last = now
      if (now - last >= 33) {
        elapsed += (now - last) / 1000
        last = now
        draw()
      }
      frame = requestAnimationFrame(animate)
    }

    function sync() {
      cancelAnimationFrame(frame)
      last = 0
      if (motion.matches) {
        elapsed = 0
        draw()
      }
      if (visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(animate)
    }

    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    const size = new ResizeObserver(resize)
    viewport.observe(hero)
    size.observe(hero)
    size.observe(content)
    for (const layer of layers) {
      layer.image.onload = () => {
        layer.tile = prepareCloudTile(layer.image, layer.reinforcement)
        draw()
      }
      layer.image.src = layer.source
    }
    resize()
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)

    return () => {
      cancelAnimationFrame(frame)
      viewport.disconnect()
      size.disconnect()
      for (const layer of layers) layer.image.onload = null
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', sync)
    }
  }, [])

  return <canvas ref={canvasRef} className="v4-sky" aria-hidden="true" />
}
