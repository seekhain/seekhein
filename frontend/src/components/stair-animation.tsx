import { useEffect, useId, useRef } from 'react'
import { PARTICLE_COUNT, STAIR_PATH, VIEW_BOX, buildLut, createSim, type Droplet, type Pose, type Sim } from '@/pages/stair-physics'

export function StairAnimation({ size, running, playbackRate }: { size: number; running: boolean; playbackRate: number }) {
  // Keep fragment identifiers safe across React ID formats.
  const filterId = 'goo' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const track = useRef<SVGPathElement>(null)
  const body = useRef<SVGGElement>(null)
  const drops = useRef<(SVGCircleElement | null)[]>([])
  const sim = useRef<Sim | null>(null)
  const paint = useRef<() => void>(() => {})
  const speed = useRef(playbackRate)

  // Build the simulation once the path exists in the DOM.
  useEffect(() => {
    const path = track.current!
    const instance = createSim(buildLut(d => path.getPointAtLength(d), path.getTotalLength()))
    const pose: Pose = { x: 0, y: 0, sx: 1, sy: 1, angle: 0, opacity: 1 }
    const drop: Droplet = { x: 0, y: 0, r: 0 }
    sim.current = instance
    paint.current = () => {
      instance.pose(pose)
      const g = body.current
      if (!g) return
      g.dataset.phase = instance.phase()
      g.setAttribute('transform', `translate(${pose.x} ${pose.y}) rotate(${pose.angle}) scale(${pose.sx} ${pose.sy})`)
      g.setAttribute('opacity', String(pose.opacity))
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const el = drops.current[i]
        if (!el) continue
        if (instance.droplet(i, drop)) {
          el.setAttribute('cx', String(drop.x)); el.setAttribute('cy', String(drop.y)); el.setAttribute('r', String(drop.r))
        } else el.setAttribute('r', '0')
      }
    }
    paint.current()
    return () => { sim.current = null; paint.current = () => {} }
  }, [])

  useEffect(() => { speed.current = playbackRate }, [playbackRate])

  // Pausing stops the clock; the sim keeps its state, so Play resumes mid-motion.
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last: number | null = null
    const frame = (now: number) => {
      // first frame uses the rAF timestamp so every instance on the page stays in lockstep
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05)
      last = now
      sim.current?.advance(dt * speed.current)
      paint.current()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running])

  return <svg aria-hidden="true" focusable="false" viewBox={VIEW_BOX} fill="none" width={size} height={size} className="shrink-0 overflow-visible text-primary" data-running={running} data-speed={playbackRate}>
    <defs>
      {/* Blur + alpha threshold: shapes that touch fuse into one liquid surface. */}
      <filter id={filterId} filterUnits="userSpaceOnUse" x="-10" y="-30" width="120" height="140" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="1.15" result="blur" />
        <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
      </filter>
    </defs>
    <path ref={track} d={STAIR_PATH} stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    {/* The square and the liquid are one element: same group, same filter, same fill. */}
    <g filter={size >= 64 ? `url(#${filterId})` : undefined} className="fill-info">
      <g ref={body} className="stair-preview-square">
        <rect x="-7" y="-7" width="14" height="14" rx="3" />
      </g>
      {Array.from({ length: PARTICLE_COUNT }, (_, i) => <circle key={i} ref={el => { drops.current[i] = el }} r="0" />)}
    </g>
  </svg>
}

