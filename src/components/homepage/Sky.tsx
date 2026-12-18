'use client'

import { useEffect, useRef } from 'react'

const designHeight = 838
const cloudVisibility = 1.15
const birdSpeed = .75
const birdDelay = 5
const birdFlight = 19 / birdSpeed
const birdRest = 10
const eagleColors = {
  wing: '#3b2a2b',
  feather: '#654c43',
  body: '#4a3431',
  white: '#f2eadb',
  beak: '#dbac53',
}
const skyLayouts = {
  hero: [
    { source: '/homepage-motion/clouds-far.webp', width: 2400, speed: 15, offset: 300, top: 0, reinforcement: .3 },
    { source: '/homepage-motion/clouds-near.webp', width: 2880, speed: 30, offset: 600, top: 0, reinforcement: .5 },
  ],
  meadow: [
    { source: '/homepage-motion/clouds-far.webp', width: 2750, speed: 9, offset: 1170, top: -.06, reinforcement: .3 },
    { source: '/homepage-motion/clouds-near.webp', width: 2240, speed: 16, offset: 190, top: .12, reinforcement: .5 },
  ],
}

function createEagle() {
  return {
    wing: new Path2D('M-1,-2 C-5,-5 -10,-7 -15,-8 C-20,-9.5 -25,-11 -28,-11 L-25,-8.5 L-29,-9 L-25,-6 L-28,-6 L-24,-3.8 L-26,-3 L-21,-1 C-14,1 -8,3 -2,4 Z'),
    feather: new Path2D('M-3,-2 C-10,-5 -17,-6.5 -25,-8 C-21,-5 -15,-2 -4,0 Z'),
    tail: new Path2D('M-2,4 L2,4 L4,11 Q0,13 -4,11 Z'),
    body: new Path2D('M-2,-7 Q0,-9 2,-7 C4,-4 3.8,1 2,7 Q0,8.5 -2,7 C-3.8,1 -4,-4 -2,-7 Z'),
    head: new Path2D('M-2.4,-5.5 C-3,-7 -2.2,-10.5 0,-11.7 C1.8,-12.6 4,-10.8 3.4,-9 L2.2,-6 Z'),
    beak: new Path2D('M2.8,-11.1 L5.4,-10.5 Q5.7,-9.5 4,-8.8 L4.2,-9.7 L3,-9.4 Z'),
  }
}

function drawEagle(ctx: CanvasRenderingContext2D, eagle: ReturnType<typeof createEagle>, x: number, y: number, scale: number, crossing: number, flightTime: number) {
  const bank = Math.sin(crossing * Math.PI * 2)
  const beatProgress = (flightTime % 12 - 3) / 1.6
  const wingbeat = beatProgress > 0 && beatProgress < 1
    ? Math.sin(beatProgress * Math.PI * 2) * Math.sin(beatProgress * Math.PI) * .28
    : 0

  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.rotate(.46 + bank * .14)
  ctx.globalAlpha = .88
  ctx.fillStyle = eagleColors.white
  ctx.fill(eagle.tail)

  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    ctx.rotate(wingbeat + side * bank * .05)
    ctx.fillStyle = eagleColors.wing
    ctx.fill(eagle.wing)
    ctx.fillStyle = eagleColors.feather
    ctx.fill(eagle.feather)
    ctx.restore()
  }

  ctx.fillStyle = eagleColors.body
  ctx.fill(eagle.body)
  ctx.fillStyle = eagleColors.white
  ctx.fill(eagle.head)
  ctx.fillStyle = eagleColors.beak
  ctx.fill(eagle.beak)
  ctx.restore()
}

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

export default function Sky({ scene }: { scene: keyof typeof skyLayouts }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const section = canvas?.parentElement
    const copy = section?.querySelector(scene === 'hero' ? '.v4-hero-content' : '.v4-statement-content')
    const context = canvas?.getContext('2d')
    if (!canvas || !section || !copy || !context) return
    const surface = canvas
    const content = copy
    const ctx = context
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const layers = skyLayouts[scene].map((cloud) => ({ ...cloud, image: new Image(), tile: null as CanvasImageSource | null }))
    const eagle = scene === 'hero' ? createEagle() : null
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
      for (const { tile, width: designWidth, offset, speed, top } of layers) {
        if (!tile) continue
        const tileWidth = designWidth * scale
        const drift = ((offset - elapsed * speed) * scale) % tileWidth
        for (let x = -((drift + tileWidth) % tileWidth); x < width; x += tileWidth) {
          ctx.drawImage(tile, x, height * top, tileWidth, designHeight * scale)
        }
      }

      if (eagle && !motion.matches) {
        const flightTime = elapsed % (birdDelay + birdFlight + birdRest) - birdDelay
        const crossing = flightTime / birdFlight
        if (crossing >= 0 && crossing <= 1) {
          const eagleScale = Math.min(1, Math.max(.66, width / ratio / 1100)) * ratio
          const margin = 33 * eagleScale
          const x = crossing * (width + 2 * margin) - margin
          const y = height * (.2 - .05 * crossing) - Math.sin(crossing * Math.PI) * 15 * ratio
          drawEagle(ctx, eagle, x, y, eagleScale, crossing, flightTime)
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
    viewport.observe(section)
    size.observe(section)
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
  }, [scene])

  return <canvas ref={canvasRef} className="v4-sky" aria-hidden="true" />
}
