'use client'

import { useEffect, useRef } from 'react'
import { useMotionPause } from './useMotionPause'

const stems = [
  {
    edge: 'left', base: 8, height: 315, reach: 44, bend: 12,
    delay: 0, depth: 1, tipSprite: 2, leafSize: 83, leaves: [.16, .32, .49, .67, .84],
  },
  {
    edge: 'left', base: 45, height: 146, reach: 37, bend: -19,
    delay: .2, depth: .62, tipSprite: 1, leafSize: 69, leaves: [.23, .49, .76],
  },
  {
    edge: 'right', base: 6, height: 229, reach: 49, bend: -9,
    delay: .31, depth: .88, tipSprite: 0, leafSize: 75, leaves: [.16, .4, .64, .83],
  },
] as const
const duration = 2.65
const atlasPath = '/homepage-motion/honeysuckle-atlas.webp'
const stemLayers = [...stems.entries()].sort(([, a], [, b]) => a.depth - b.depth)

type Sprite = { x: number; y: number; width: number; height: number; anchorX: number; anchorY: number }

const sprites: Sprite[] = [
  { x: 8, y: 2, width: 289, height: 528, anchorX: 149, anchorY: 524 },
  { x: 370, y: 107, width: 326, height: 421, anchorX: 146, anchorY: 417 },
  { x: 751, y: 7, width: 324, height: 523, anchorX: 148, anchorY: 519 },
]

function drawSprig(ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, sprite: Sprite, length: number, tilt: number, depth: number, flip = false) {
  const scale = length / sprite.height
  ctx.save()
  ctx.rotate(tilt)
  if (flip) ctx.scale(-1, 1)
  if (depth < .7) ctx.filter = 'brightness(.78) blur(.55px)'
  ctx.shadowColor = 'rgba(5,12,30,.38)'
  ctx.shadowBlur = 3 + depth * 3
  ctx.shadowOffsetX = 1.5
  ctx.shadowOffsetY = 3
  ctx.drawImage(atlas, sprite.x, sprite.y, sprite.width, sprite.height,
    -sprite.anchorX * scale, -sprite.anchorY * scale, sprite.width * scale, length)
  ctx.restore()
}


function drawLeaf(ctx: CanvasRenderingContext2D, length: number, shades: string[], tilt: number) {
  const half = length * .27
  ctx.save()
  ctx.rotate(tilt)
  const fill = ctx.createLinearGradient(-half, 0, half, -length * .8)
  fill.addColorStop(0, shades[0])
  fill.addColorStop(.45, shades[1])
  fill.addColorStop(1, shades[2])
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(-half * 1.7, -length * .26, -half, -length * .77, 0, -length)
  ctx.bezierCurveTo(half * .95, -length * .8, half * 1.6, -length * .25, 0, 0)
  ctx.fill()
  ctx.strokeStyle = shades[3]
  ctx.lineWidth = .55
  ctx.beginPath()
  ctx.moveTo(0, -1)
  ctx.quadraticCurveTo(-half * .1, -length * .45, 0, -length * .94)
  ctx.stroke()
  ctx.restore()
}

function drawFlowerCluster(ctx: CanvasRenderingContext2D, size: number, shades: string[]) {
  // The last opposite leaves join to form a disk beneath the terminal flower cluster.
  ctx.fillStyle = shades[1]
  ctx.beginPath()
  ctx.ellipse(0, 0, size * 1.15, size * .45, -.12, 0, Math.PI * 2)
  ctx.fill()

  const angles = [-.91, -.48, -.12, .26, .66]
  for (const [index, angle] of angles.entries()) {
    const length = size * (1.52 + (index % 3) * .2)
    ctx.save()
    ctx.rotate(angle)
    const petal = ctx.createLinearGradient(0, 0, 0, -length)
    petal.addColorStop(0, '#a83e1e')
    petal.addColorStop(.68, '#ea7338')
    petal.addColorStop(1, '#ffb072')
    ctx.fillStyle = petal
    ctx.beginPath()
    ctx.moveTo(-size * .08, 0)
    ctx.bezierCurveTo(-size * .1, -length * .55, -size * .23, -length * .73, -size * .3, -length)
    ctx.quadraticCurveTo(-size * .13, -length * 1.1, 0, -length)
    ctx.quadraticCurveTo(size * .2, -length * 1.08, size * .32, -length * .98)
    ctx.bezierCurveTo(size * .2, -length * .72, size * .16, -length * .38, size * .11, 0)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#ffd7a6'
    ctx.lineWidth = .65
    ctx.beginPath()
    ctx.moveTo(size * .04, -length * .81)
    ctx.quadraticCurveTo(size * .03, -length, size * .12, -length * 1.09)
    ctx.stroke()
    ctx.restore()
  }
}

export default function CallVines({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const control = useMotionPause(paused)

  useEffect(() => {
    const playback = control.current
    const canvas = canvasRef.current
    const section = canvas?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !section || !ctx) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const css = getComputedStyle(section)
    const shades = ['--v4-pine', '--v4-olive', '--v4-sage', '--v4-lichen'].map((token) => css.getPropertyValue(token).trim())
    const atlas = new Image()
    let atlasReady = false
    let width = 0
    let height = 0
    let elapsed = 0
    let visible = false
    let previous = 0
    let frame = 0

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      const staticFrame = motion.matches || (playback.paused && elapsed === 0)
      const spread = Math.min(1, width / 1280)
      const rise = Math.min(1, (height - 20) / 360, .22 + width / 1500)
      for (const [index, stem] of stemLayers) {
        const progress = staticFrame ? 1 : Math.min(1, Math.max(0, elapsed / duration - stem.delay))
        const grown = progress ** 2 * (3 - 2 * progress)
        const breeze = staticFrame ? 0 : Math.sin(elapsed * (.72 + stem.depth * .22) + index * 1.7) * (3 + stem.depth * 4)
        const point = (t: number) => {
          const inward = spread * (stem.base + stem.reach * t ** 1.7 + stem.bend * Math.sin(t * Math.PI) + breeze * t ** 2)
          return {
            x: stem.edge === 'left' ? inward : width - inward,
            y: height + 12 - stem.height * rise * t,
          }
        }

        ctx.beginPath()
        const root = point(0)
        ctx.moveTo(root.x, root.y)
        for (let step = 1; step <= 24; step++) {
          const p = point(grown * step / 24)
          ctx.lineTo(p.x, p.y)
        }
        ctx.lineWidth = Math.max(1.15, spread * 2.9 * stem.depth)
        ctx.strokeStyle = shades[0]
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.lineWidth *= .44
        ctx.strokeStyle = shades[1]
        ctx.stroke()

        const atStem = (position: number, drawPart: () => void) => {
          const start = point(position)
          const next = point(position + .01)
          ctx.save()
          ctx.translate(start.x, start.y)
          ctx.rotate(Math.atan2(next.y - start.y, next.x - start.x) + Math.PI / 2)
          drawPart()
          ctx.restore()
        }

        for (const [leafIndex, position] of stem.leaves.entries()) {
          const unfurl = Math.min(1, Math.max(0, (grown - position + .025) / .14))
          if (unfurl <= 0) continue
          const length = stem.leafSize * (.72 - position * .38) * Math.max(.32, spread) * unfurl
          atStem(position, () => {
            ctx.globalAlpha = unfurl * (.66 + .34 * stem.depth)
            if (atlasReady) {
              const outward = leafIndex % 2 === 0
              const tilt = (outward ? -.91 : .86) + breeze / 94
              drawSprig(ctx, atlas, sprites[1], length * 1.65, tilt, stem.depth, !outward)
              if (leafIndex % 2 === 0) {
                drawSprig(ctx, atlas, sprites[1], length * 1.15, -tilt * .88, stem.depth, outward)
              }
            } else {
              drawLeaf(ctx, length, shades, -.94 + breeze / 90)
              drawLeaf(ctx, length * .92, shades, 1.02 + breeze / 90)
            }
          })
        }

        const bloom = staticFrame ? 1 : Math.min(1, Math.max(0, (progress - .76) / .24))
        if (bloom > 0) {
          atStem(grown, () => {
            ctx.globalAlpha = bloom
            const size = (index === 1 ? 16 : 23) * Math.max(.33, spread) * bloom
            if (atlasReady) {
              drawSprig(ctx, atlas, sprites[stem.tipSprite], size * 4.25, breeze / 100, stem.depth)
            } else {
              drawFlowerCluster(ctx, size, shades)
            }
          })
        }

      }
    }

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick)
      if (previous && time - previous < 32) return
      if (previous) elapsed += Math.min(.08, (time - previous) / 1000)
      previous = time
      draw()
    }

    const sync = () => {
      cancelAnimationFrame(frame)
      previous = 0
      if (visible && !motion.matches && !document.hidden && !playback.paused) {
        frame = requestAnimationFrame(tick)
      } else {
        draw()
      }
    }

    const resize = () => {
      const bounds = section.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw()
    }

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    }, { threshold: .2 })
    const size = new ResizeObserver(resize)
    visibility.observe(section)
    size.observe(section)
    resize()
    atlas.onload = () => {
      atlasReady = atlas.naturalWidth === 1080 && atlas.naturalHeight === 540
      if (atlasReady) draw()
    }
    atlas.fetchPriority = 'low'
    atlas.src = atlasPath
    playback.sync = sync
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)

    return () => {
      playback.sync = undefined
      atlas.onload = null
      cancelAnimationFrame(frame)
      visibility.disconnect()
      size.disconnect()
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', sync)
    }
  }, [control])

  return <canvas ref={canvasRef} className="v4-call-vines" data-plant="Lonicera ciliosa" aria-hidden="true" />
}
