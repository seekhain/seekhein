import { useState, useSyncExternalStore } from 'react'
import { BrandIcon } from '@/components/brand-icon'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import { StairAnimation } from '@/components/stair-animation'

const motionQuery = '(prefers-reduced-motion: reduce)'
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(motionQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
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
      <div><h1 className="text-2xl font-semibold sm:text-3xl">One step at a time.</h1><p className="mt-2 max-w-lg text-sm text-muted-foreground">A loading animation built from our mark. The square is one body that is both solid and liquid: it starts at the bottom, bounces up the steps, melts into the top of the stair line, and flows back down to form a square again.</p></div>
      <div className="flex min-h-80 items-center justify-center rounded-xl border bg-card p-8" aria-label="Large animation preview">
        <StairAnimation size={220} running={running} playbackRate={playbackRate} />
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Button variant="outline" onClick={() => { if (running) setPlaying(false); else { setAllowMotion(true); setPlaying(true) } }}>{running ? 'Pause animation' : 'Play animation'}</Button>
        <label className="flex flex-wrap items-center gap-3 text-sm">Playback speed<input aria-label="Playback speed" type="range" min="0.5" max="1.5" step="0.1" value={playbackRate} onChange={event => setPlaybackRate(Number(event.target.value))} className="w-36 accent-primary" /><span className="w-10 tabular-nums">{playbackRate.toFixed(1)}×</span></label>
        <p role="status" className="text-xs text-muted-foreground">{running ? 'Bounce up → pause → jump in → flow → push out' : 'Animation paused'}</p>
      </div>
      {reducedMotion && <p className="text-sm text-muted-foreground">Your browser requests reduced motion. This preview starts paused; Play animation lets you review it explicitly.</p>}
      <div className="grid gap-4 border-t pt-6 sm:grid-cols-3">
        {[24, 40, 64].map(size => <div key={size} className="flex items-center gap-4 rounded-lg border bg-card px-4 py-5"><StairAnimation size={size} running={running} playbackRate={playbackRate} /><div><p className="text-sm font-medium">{size}px preview</p><p className="text-xs text-muted-foreground">Loading…</p></div></div>)}
      </div>
    </section>
    <footer className="border-t pt-4 text-xs text-muted-foreground">Standalone preview · Existing app loaders are unchanged.</footer>
  </main>
}
