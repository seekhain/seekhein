import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { BrandIcon } from '@/components/brand-icon'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import { PARTICLE_COUNT, STAIR_PATH, VIEW_BOX, buildLut, createSim, type Droplet, type Pose, type Sim } from './stair-physics'

const motionQuery = '(prefers-reduced-motion: reduce)'
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(motionQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function StairAnimation({ size, running, playbackRate }: { size: number; running: boolean; playbackRate: number }) {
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
      const g = body.current!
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
    return () => { sim.current = null }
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
    <g filter={size >= 64 ? `url(#${filterId})` : undefined} className="fill-[#a5bbd8] dark:fill-accent-foreground">
      <g ref={body} className="stair-preview-square">
        <rect x="-7" y="-7" width="14" height="14" rx="3" />
      </g>
      {Array.from({ length: PARTICLE_COUNT }, (_, i) => <circle key={i} ref={el => { drops.current[i] = el }} r="0" />)}
    </g>
  </svg>
}

export function LoaderPreviewPage() {
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => true)
  const [allowMotion, setAllowMotion] = useState(false)
  const [playing, setPlaying] = useState(true)
  const [playbackRate, setPlaybackRate] = useState(1.2)
  const running = playing && (!reducedMotion || allowMotion)
  return <main className="mx-auto flex min-h-svh w-full max-w-5xl flex-col px-5 py-6 sm:px-10">
    <header className="flex items-center justify-between border-b pb-5"><div className="flex items-center gap-3"><BrandIcon /><span className="text-lg font-semibold">Seekhein<span className="text-primary">.</span></span><span className="hidden border-l pl-3 text-sm text-muted-foreground sm:inline">Motion preview</span></div><ThemeToggle /></header>
    <section className="flex flex-1 flex-col justify-center gap-8 py-10">
      <div><h1 className="text-2xl font-semibold sm:text-3xl">One step at a time.</h1><p className="mt-2 max-w-lg text-sm text-muted-foreground">A loading animation built from our mark. The square is one body that is both solid and liquid: it melts into the top of the stair line, runs down the channel, pools back into a square at the bottom, and bounces up the steps.</p></div>
      <div className="flex min-h-80 items-center justify-center rounded-xl border bg-card p-8" aria-label="Large animation preview">
        <StairAnimation size={220} running={running} playbackRate={playbackRate} />
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Button variant="outline" onClick={() => { if (running) setPlaying(false); else { setAllowMotion(true); setPlaying(true) } }}>{running ? 'Pause animation' : 'Play animation'}</Button>
        <label className="flex flex-wrap items-center gap-3 text-sm">Playback speed<input aria-label="Playback speed" type="range" min="0.5" max="1.5" step="0.1" value={playbackRate} onChange={event => setPlaybackRate(Number(event.target.value))} className="w-36 accent-primary" /><span className="w-10 tabular-nums">{playbackRate.toFixed(1)}×</span></label>
        <p role="status" className="text-xs text-muted-foreground">{running ? 'Pause → jump in → flow → push out → bounce up' : 'Animation paused'}</p>
      </div>
      {reducedMotion && <p className="text-sm text-muted-foreground">Your browser requests reduced motion. This preview starts paused; Play animation lets you review it explicitly.</p>}
      <div className="grid gap-4 border-t pt-6 sm:grid-cols-3">
        {[24, 40, 64].map(size => <div key={size} className="flex items-center gap-4 rounded-lg border bg-card px-4 py-5"><StairAnimation size={size} running={running} playbackRate={playbackRate} /><div><p className="text-sm font-medium">{size}px preview</p><p className="text-xs text-muted-foreground">Loading…</p></div></div>)}
      </div>
    </section>
    <footer className="border-t pt-4 text-xs text-muted-foreground">Standalone preview · Existing app loaders are unchanged.</footer>
  </main>
}
