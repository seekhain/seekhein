import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { randomUuid } from '@/lib/uuid'
import { Toast } from '@base-ui/react/toast'
import { useAuth } from '@/components/auth-provider'
import { WorkspaceIcon } from '@/components/workspace-icon'
import { NotificationContext, type NotificationApi } from '@/lib/notifications-context'
import type { FeedbackTone } from '@/lib/feedback'

// Single positioning configuration; sidebar geometry is measured, never guessed.
const TOAST_POSITION = { inset: 12, gap: 8, maxWidth: 380, drawerBreakpoint: 1024 } as const
type ToastData = { count: number; duration: number }
export function NotificationProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  return <Toast.Provider key={profile?.id ?? 'signed-out'} timeout={0} limit={2}><Notifications>{children}</Notifications></Toast.Provider>
}
function Notifications({ children }: { children: ReactNode }) {
  const { add, close, toasts } = Toast.useToastManager<ToastData>()
  const records = useRef(new Map<string, { id: string; count: number }>())
  const notify = useCallback<NotificationApi['notify']>((title, description, tone = 'success', id, options) => {
    const signature = JSON.stringify([tone, title, description])
    const existing = records.current.get(signature)
    const record = existing ?? { id: id ?? randomUuid(), count: 0 }
    // Explicit IDs still update their existing toast when the message changes.
    for (const [key, value] of records.current) if (key !== signature && value.id === record.id) records.current.delete(key)
    record.count++
    records.current.set(signature, record)
    const persistent = options?.persistent ?? (tone === 'error' || (tone === 'warning' && title !== 'Editor action blocked'))
    return add({ id: record.id, title, description, type: tone, priority: 'low', timeout: 0,
      data: { count: record.count, duration: persistent ? 0 : tone === 'warning' ? 8000 : 6000 },
      actionProps: options?.action ? { children: options.action.label, onClick: options.action.onClick } : undefined,
      onClose: () => { if (records.current.get(signature) === record) records.current.delete(signature) },
    })
  }, [add])
  const value = useMemo(() => ({ notify, dismiss: close }), [notify, close])
  const [paused, setPaused] = useState(false)
  const viewport = useRef<HTMLDivElement>(null)
  const hovering = useRef(false)
  const syncPause = useCallback(() => setPaused(document.hidden || !document.hasFocus() || hovering.current || !!viewport.current?.contains(document.activeElement)), [])
  const [left, setLeft] = useState(TOAST_POSITION.inset as number)
  useEffect(() => {
    let frame = 0
    // Follow the actual sidebar edge throughout its CSS width transition and route changes.
    const measure = () => {
      const sidebar = document.querySelector('[data-slot="sidebar-container"]')
      const edge = innerWidth >= TOAST_POSITION.drawerBreakpoint && sidebar ? sidebar.getBoundingClientRect().right : 0
      setLeft(edge + TOAST_POSITION.inset)
      frame = requestAnimationFrame(measure)
    }
    if (toasts.length) measure()
    document.addEventListener('visibilitychange', syncPause)
    window.addEventListener('focus', syncPause); window.addEventListener('blur', syncPause)
    syncPause()
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', syncPause); window.removeEventListener('focus', syncPause); window.removeEventListener('blur', syncPause) }
  }, [syncPause, toasts.length])
  return <NotificationContext.Provider value={value}>{children}<Toast.Portal>
    <Toast.Viewport ref={viewport} aria-label="Notifications" aria-live="polite" onPointerEnter={() => { hovering.current = true; syncPause() }} onPointerLeave={() => { hovering.current = false; syncPause() }} onFocusCapture={syncPause} onBlurCapture={() => queueMicrotask(syncPause)}
      className="notification-stack pointer-events-none fixed z-[100] flex flex-col outline-none"
      style={{ top: `calc(var(--header-height, 48px) + ${TOAST_POSITION.inset}px)`, left, gap: TOAST_POSITION.gap, '--toast-max-width': `${TOAST_POSITION.maxWidth}px`, '--toast-left': `${left}px`, '--toast-inset': `${TOAST_POSITION.inset}px` } as CSSProperties}>
      {toasts.map(toast => <Notification key={toast.id} toast={toast} paused={paused} close={close} />)}
    </Toast.Viewport>
  </Toast.Portal></NotificationContext.Provider>
}
function ToastIcon({ tone }: { tone: FeedbackTone }) {
  // Lucide CircleCheck, TriangleAlert, CircleX and Info geometry, without a new dependency.
  return <span className="notification-icon flex size-8 shrink-0 items-center justify-center rounded-lg"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {tone === 'warning' ? <><path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4m0 4h.01" /></> : <><circle cx="12" cy="12" r="10" />{tone === 'success' ? <path d="m9 12 2 2 4-4" /> : tone === 'error' ? <path d="m15 9-6 6m0-6 6 6" /> : <path d="M12 16v-4m0-4h.01" />}</>}
  </svg></span>
}
function Notification({ toast, paused, close }: { toast: Toast.Root.ToastObject<ToastData>; paused: boolean; close: (id: string) => void }) {
  const progress = useRef<HTMLDivElement>(null)
  const remaining = useRef(toast.data?.duration ?? 0)
  const duration = toast.data?.duration ?? 0
  // Base UI exposes no remaining-time/progress API. One clock owns both the bar
  // and auto-dismiss so hover, focus, visibility and dedupe resets cannot drift.
  useEffect(() => { remaining.current = duration; if (progress.current) progress.current.style.transform = 'scaleX(1)' }, [duration, toast.updateKey])
  useEffect(() => {
    if (!duration || paused || toast.limited || toast.transitionStatus === 'ending') return
    let frame = 0, last = performance.now()
    const tick = (now: number) => {
      remaining.current = Math.max(0, remaining.current - (now - last)); last = now
      if (progress.current) progress.current.style.transform = `scaleX(${remaining.current / duration})`
      if (!remaining.current) close(toast.id)
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [duration, paused, toast.limited, toast.transitionStatus, toast.updateKey, toast.id, close])
  const tone = (toast.type ?? 'info') as FeedbackTone
  const urgent = tone === 'error' || tone === 'warning'
  return <Toast.Root toast={toast} data-tone={tone} role={urgent ? 'alert' : 'status'} aria-live={urgent ? 'assertive' : 'polite'} aria-hidden={false} swipeDirection="left"
    className="notification pointer-events-auto relative overflow-hidden rounded-lg border bg-popover p-3 text-popover-foreground shadow-md outline-none transition-[opacity,transform] duration-200 data-starting-style:-translate-x-3 data-starting-style:opacity-0 data-ending-style:opacity-0 data-limited:hidden motion-reduce:transform-none focus-visible:ring-2 focus-visible:ring-ring">
    <Toast.Content className="flex items-start gap-3 pr-7"><ToastIcon tone={tone} /><div className="min-w-0 flex-1">
      <div className="flex items-start gap-2"><Toast.Title className="text-sm font-semibold leading-[1.25]" />{(toast.data?.count ?? 1) > 1 && <span className="shrink-0 text-xs text-muted-foreground" aria-label={`${toast.data!.count} occurrences`}>×{toast.data!.count}</span>}</div>
      <Toast.Description className="mt-1 break-words text-[13px] leading-[1.45] text-muted-foreground" />
    </div></Toast.Content>
    {toast.actionProps && <div className="mt-2 flex justify-end"><Toast.Action className="rounded px-2 py-1 text-xs font-medium underline underline-offset-2 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" /></div>}
    <Toast.Close aria-hidden={false} aria-label="Dismiss notification" className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><WorkspaceIcon name="close" /></Toast.Close>
    {duration > 0 && <div aria-hidden="true" ref={progress} className="notification-progress absolute inset-x-0 bottom-0 h-0.5 origin-left" />}
  </Toast.Root>
}
