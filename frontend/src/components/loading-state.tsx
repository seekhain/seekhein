import { useSyncExternalStore } from 'react'
import { StairAnimation } from '@/components/stair-animation'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'

export function LoadingStatus({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div role="status" className={`flex items-center gap-2 text-sm text-muted-foreground ${className}`}><Spinner /><span>{children}</span></div>
}

export function ContentSkeleton({ label = 'Loading…', cards = false }: { label?: string; cards?: boolean }) {
  return <div className="space-y-4">
    <LoadingStatus>{label}</LoadingStatus>
    <div aria-hidden="true" className={cards ? 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
      {Array.from({ length: cards ? 6 : 3 }, (_, index) => <div key={index} className="space-y-3 rounded-sm border bg-card p-5">
        {cards && <Skeleton className="mb-5 size-10 rounded-sm" />}
        <Skeleton className="h-4 w-2/3 rounded-sm" /><Skeleton className="h-3 w-5/6 rounded-sm" />
        {cards && <Skeleton className="mt-6 h-3 w-1/3 rounded-sm" />}
      </div>)}
    </div>
  </div>
}

export function LabSkeleton() {
  return <div aria-busy="true" className="h-full min-h-0 overflow-auto lg:overflow-hidden">
    <span role="status" className="sr-only">Loading lab…</span>
    <div aria-hidden="true" className="grid min-h-full lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,38fr)_minmax(0,62fr)]">
      <div className="flex min-h-64 min-w-0 flex-col border-b bg-background lg:min-h-0 lg:border-r lg:border-b-0">
        <div className="flex h-(--header-height) shrink-0 items-center border-b px-4"><Skeleton className="h-4 w-40" /></div>
        <div className="space-y-5 overflow-hidden p-5">
          {Array.from({ length: 7 }, (_, line) => <Skeleton key={line} className={`h-3 ${line % 3 === 0 ? 'w-1/2' : 'w-5/6'}`} />)}
        </div>
      </div>
      <div className="grid h-[75dvh] min-h-[440px] min-w-0 grid-rows-[minmax(0,72fr)_minmax(0,28fr)] lg:h-full lg:min-h-0">
        <div className="flex min-h-0 flex-col bg-editor-bg">
          <div className="flex h-(--header-height) shrink-0 items-center justify-between border-b px-4"><Skeleton className="h-4 w-28" /><Skeleton className="h-8 w-32" /></div>
          <div className="min-h-0 flex-1 space-y-4 overflow-hidden p-5">
            {Array.from({ length: 8 }, (_, line) => <Skeleton key={line} className={`h-3 ${line % 3 === 0 ? 'w-1/3' : 'w-2/3'}`} />)}
          </div>
          <div className="flex h-8 shrink-0 items-center justify-between border-t px-4"><Skeleton className="h-3 w-12" /><Skeleton className="h-3 w-32" /></div>
        </div>
        <div className="min-h-0 overflow-hidden border-t bg-console-bg">
          <div className="flex h-(--header-height) items-center gap-4 border-b px-4"><Skeleton className="h-4 w-16" /><Skeleton className="h-4 w-12" /></div>
          <div className="space-y-4 p-4"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-1/3" /></div>
        </div>
      </div>
    </div>
  </div>
}

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
function subscribeReducedMotion(listener: () => void) {
  const query = window.matchMedia(reducedMotionQuery)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}
export function AccountLoading() {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(reducedMotionQuery).matches, () => true)
  return <div role="status" className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
    <StairAnimation size={96} running={!reducedMotion} playbackRate={1.2} />
    <span className="text-sm text-muted-foreground">Loading account…</span>
  </div>
}
