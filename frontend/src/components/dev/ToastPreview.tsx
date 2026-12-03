// TEMPORARY: development-only toast preview. Remove this file and its App route when finished.
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import { useNotifications } from '@/hooks/use-notifications'
import type { FeedbackTone } from '@/lib/feedback'

const examples: { title: string; description: string; tone: FeedbackTone; live: boolean }[] = [
  { title: 'Course created', description: 'You can now add students and upload labs.', tone: 'success', live: true },
  { title: 'Submission limit saved', description: 'Earlier saved versions are preserved.', tone: 'success', live: true },
  { title: 'Activity sync needs attention', description: 'Sync is pending. It will retry automatically. Keep this page open.', tone: 'warning', live: true },
  { title: 'Editor action blocked', description: 'This paste was blocked by the lab’s integrity policy.', tone: 'warning', live: true },
  { title: 'Something went wrong', description: 'Example error notification. No request was made and no data was changed.', tone: 'error', live: false },
  { title: 'Information', description: 'Example informational notification using the current theme.', tone: 'info', live: false },
]
export function ToastPreview() {
  const [actionCount, setActionCount] = useState(0)
  const { notify, dismiss } = useNotifications()
  const ids = useRef(new Set<string>())
  useEffect(() => {
    const active = ids.current
    return () => { for (const id of active) dismiss(id) }
  }, [dismiss])
  function show(example: typeof examples[number]) {
    ids.current.add(notify(example.title, example.description, example.tone))
  }
  function clear() { for (const id of ids.current) dismiss(id); ids.current.clear() }
  return <main className="mx-auto max-w-4xl space-y-6 p-6">
    <header className="flex items-center justify-between gap-4"><h1 className="text-xl font-medium">Toast preview</h1><ThemeToggle /></header>
    <p className="text-sm text-muted-foreground">Four styles: success, warning, error, and info. Up to two notifications are visible at once. Action-needed warnings and errors stay until dismissed. Blocked-editor warnings last 8 seconds; success and info last 6 seconds. Timers pause on hover, focus, or when the tab is hidden. These previews do not modify account or lab data.</p>
    <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { show(examples[0]); show(examples[2]) }}>Preview stacked toasts</Button><Button variant="outline" onClick={() => [examples[0], examples[2], examples[4], examples[5]].forEach(show)}>All four types</Button>
      <Button variant="outline" onClick={() => ids.current.add(notify('Preview action', 'Try the action below. It only updates this preview.', 'info', undefined, { action: { label: 'Try action', onClick: () => setActionCount(count => count + 1) } }))}>Toast with action</Button>
      <Button variant="outline" onClick={() => ids.current.add(notify('Long message preview', 'This is a longer notification to check wrapping on narrow screens. Your work remains on this device. If synchronization cannot finish, keep the page open and contact your teacher with the details of the issue. This example does not send any requests.', 'info'))}>Long message</Button>
      <Button variant="outline" onClick={() => { show(examples[0]); show(examples[0]) }}>Duplicate toast</Button>
      <Button variant="outline" onClick={() => show(examples[4])}>Persistent error</Button>
      <Button variant="ghost" onClick={clear}>Dismiss all previews</Button></div>
    <p role="status" className="text-sm">Preview actions completed: {actionCount}</p>
    <div className="grid gap-4 sm:grid-cols-2">{examples.map(example => <section key={example.title} className="space-y-3 rounded-xl border bg-card p-4">
      <div><h2 className="font-medium">{example.title}</h2><p className="text-xs text-foreground">{example.tone} · {example.live ? 'Used in the app' : 'Preview only'}</p></div>
      <p className="text-sm text-muted-foreground">{example.description}</p>
      <Button variant="outline" size="sm" onClick={() => show(example)}>Show {example.title.toLowerCase()}</Button>
    </section>)}</div>
  </main>
}
