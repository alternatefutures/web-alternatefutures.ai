'use client'

import { useEffect, useRef } from 'react'
import { useMotionPause } from './useMotionPause'

const designHeight = 838
const cloudVisibility = 1.15
const birdSpeed = .75
const birdDelay = 5
const birdFlight = 19 / birdSpeed
const birdRest = 10
const eagleContrast = .7
const skyLayouts = {
  hero: [
    { source: '/homepage-motion/clouds-far.webp', width: 2400, speed: 15, offset: 300, top: 0, reinforcement: .3 },
    { source: '/homepage-motion/clouds-near.webp', width: 2880, speed: 30, offset: 600, top: 0, reinforcement: .5 },
  ],
  meadow: [
    // Start the bright streaks above the copy, with enough upwind sky for narrow screens.
    { source: '/homepage-motion/clouds-far.webp', width: 2750, speed: 14, offset: 1260, top: -.015, reinforcement: .3 },
    { source: '/homepage-motion/clouds-near.webp', width: 2240, speed: 30, offset: 740, top: -.135, reinforcement: .5 },
  ],
}

// The body points along +x. Each wing is drawn from shoulder to tip in
// its own plane, then projected at the current viewing and banking angles.
function createEagle() {
  // Composite the whole silhouette once so overlapping feathers soften equally.
  const layer = document.createElement('canvas')
  layer.width = layer.height = 80
  return {
    brush: layer.getContext('2d'),
    wing: new Path2D('M0 4 C6 4 11 6 17 5 Q23 5 29 3 L25 2 Q28 2 30 0 L25 -1 L30 -3 L25 -3 L29 -6 L24 -5 L27 -8 Q20 -6 16 -6 C9 -7 5 -6 0 -4 Z'),
    coverts: new Path2D('M0 3 Q10 6 20 4 L23 0 Q14 -2 0 -1 Z'),
    tail: new Path2D('M-5 -2 L-13 -4 Q-15 0 -13 4 L-5 2 Z'),
    body: new Path2D('M-9 0 Q-3 -5 6 -3 L10 -1 L9 2 Q0 5 -9 0 Z'),
    head: new Path2D('M6 -2 Q11 -5 13 -1 L12 1 Q10 2 6 2 L7 0 Z'),
    beak: new Path2D('M12 -2 Q16 -2 15 1 L14 0 L12 0 Z'),
  }
}

function drawEagle(
  sky: CanvasRenderingContext2D, eagle: ReturnType<typeof createEagle>,
  elapsed: number, width: number, skyHeight: number, ratio: number,
) {
  const cycle = birdDelay + birdFlight + birdRest
  const time = elapsed % cycle - birdDelay
  const ctx = eagle.brush
  if (!ctx || time < 0 || time > birdFlight || skyHeight <= 0) return

  // Slow the horizontal drift through the high bank, then glide out of it.
  const pass = Math.floor(elapsed / cycle)
  const phase = .75 * Math.sin(pass * 2.4)
  const t = time / birdFlight
  const start = 1.05 + phase
  const drift = 2 * Math.PI * t + start
  const progress = t + .04 * (Math.sin(drift) - Math.sin(start))
  const span = Math.min(34, Math.max(23, width / ratio * .03)) * ratio
  const distance = width + 2 * span
  const x = distance * progress - span
  // A broad climb and a shallower second sweep, bounded by the space above the copy.
  const turnRate = 3.2 * Math.PI
  const arc = turnRate * t - .29 * Math.PI + phase
  const lift = .5 * arc + .55
  const clearance = Math.max(0, skyHeight * .5 - span * .75)
  const range = Math.min(skyHeight * .35, width * .078, clearance)
  const y = skyHeight * .5 + range * (.76 * Math.cos(arc) + .23 * Math.cos(lift))

  // Pitch follows the tangent and bank follows the curvature of that arc.
  const dx = distance * (1 + .04 * 2 * Math.PI * Math.cos(drift))
  const dy = -range * turnRate * (.76 * Math.sin(arc) + .23 * .5 * Math.sin(lift))
  const pitch = Math.atan2(dy, dx)
  const bank = -.34 * (.76 * Math.cos(arc) + .23 * .25 * Math.cos(lift))
  const view = .68 + .13 * Math.sin(arc)
  const roll = .64 + bank + .025 * Math.sin(time * 1.4)
  const scale = span / 60 * (.96 + .06 * Math.cos(arc))

  // Long glides, with a single soft wing correction as the eagle takes lift.
  const correction = (time - 7 - phase * 2) / 2.1
  const flex = correction > 0 && correction < 1
    ? .14 * Math.sin(2 * Math.PI * correction) * Math.sin(Math.PI * correction)
    : 0

  const layer = ctx.canvas
  const left = Math.floor(x) - layer.width / 2
  const top = Math.floor(y) - layer.height / 2
  ctx.clearRect(0, 0, layer.width, layer.height)
  ctx.save()
  ctx.translate(x - left, y - top)
  ctx.rotate(pitch)
  ctx.scale(scale, scale)
  ctx.globalAlpha = .84
  ctx.fillStyle = '#f2eadb'
  ctx.fill(eagle.tail)
  for (const side of [-1, 1]) {
    ctx.save()
    const reach = side * Math.sin(view) * Math.cos(roll)
    const height = side * Math.sin(roll) - flex
    ctx.transform(reach, height, Math.cos(view), 0, 0, 0)
    ctx.fillStyle = '#3b2a2b'
    ctx.fill(eagle.wing)
    ctx.fillStyle = '#59413a'
    ctx.fill(eagle.coverts)
    ctx.restore()
  }
  ctx.fillStyle = '#42302e'
  ctx.fill(eagle.body)
  ctx.fillStyle = '#f2eadb'
  ctx.fill(eagle.head)
  ctx.fillStyle = '#dbac53'
  ctx.fill(eagle.beak)
  ctx.restore()

  sky.save()
  sky.globalAlpha = eagleContrast
  sky.drawImage(layer, left, top)
  sky.restore()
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

export default function Sky({ scene, paused }: { scene: keyof typeof skyLayouts; paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const control = useMotionPause(paused)

  useEffect(() => {
    const playback = control.current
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
    let skyHeight = 0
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

      if (eagle && !motion.matches) drawEagle(ctx, eagle, elapsed, width, skyHeight, ratio)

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
      skyHeight = Math.min(bounds.height * .28, text.top - bounds.top) * ratio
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
      if (visible && !document.hidden && !motion.matches && !playback.paused) frame = requestAnimationFrame(animate)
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
    playback.sync = sync
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)

    return () => {
      playback.sync = undefined
      cancelAnimationFrame(frame)
      viewport.disconnect()
      size.disconnect()
      for (const layer of layers) layer.image.onload = null
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', sync)
    }
  }, [scene, control])

  return <canvas ref={canvasRef} className="v4-sky" aria-hidden="true" />
}
