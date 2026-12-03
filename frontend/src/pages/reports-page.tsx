import { SelectControl } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { ControlTooltip } from '@/components/control-tooltip'
import { WorkspaceIcon } from '@/components/workspace-icon'
import { Field, FinalBadge, IntegrityBadge, ReportBadge, ReportTime, SubmittedCodeLink } from '@/components/report-elements'
import { dayLabel, eventGroup, eventLabel, executionLabel, fullTimestamp, humanize, reportFilters, reportStudents } from '@/lib/report-presentation'
import { Tabs } from '@base-ui/react/tabs'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import type { LabReport } from '@/lib/submission-contract'
import { ExecutionOutput } from "@/components/execution-output"
import { Notice } from "@/components/ui/notice"
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { api, ApiError } from '@/lib/api'
import { studentReport, submittedCode, labReport, reviewLabel, type IntegritySummary, type AcceptedSubmission } from '@/lib/submission-contract'
import { Button, buttonVariants } from '@/components/ui/button'
import { LoadingStatus } from '@/components/loading-state'

function useReport<T>(path: string, parse: (value: unknown) => T, poll = false) {
  const [data, setData] = useState<{ path: string; value: T } | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined
    async function load() {
      let stop = false
      setRefreshing(true)
      try {
        const value = parse(await api<unknown>(path, { signal: controller.signal }))
        if (!controller.signal.aborted) { setData({ path, value }); setError(''); setUpdatedAt(Date.now()) }
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Unable to load report.')
        stop = error instanceof ApiError && [401, 403, 404].includes(error.status)
      } finally {
        if (!controller.signal.aborted) setRefreshing(false)
        if (poll && !stop && !controller.signal.aborted) timer = window.setTimeout(() => { if (!document.hidden) void load(); else timer = window.setTimeout(loadWhenVisible, 1000) }, 10_000)
      }
    }
    function loadWhenVisible() { if (!document.hidden) void load(); else timer = window.setTimeout(loadWhenVisible, 1000) }
    void load()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [path, parse, attempt, poll])
  return { data: data?.path === path ? data.value : null, error, refreshing, updatedAt, retry: () => { setError(''); setAttempt(value => value + 1) } }
}
function ReportState({ error, retry }: { error: string; retry: () => void }) {
  return error ? <Notice tone="error" title="Report could not be loaded" actions={<Button variant="outline" size="sm" onClick={retry}>Retry report</Button>}>{error}</Notice> : <LoadingStatus>Loading report…</LoadingStatus>
}
export function IntegrityDetails({ value }: { value: IntegritySummary }) {
  const [expanded, setExpanded] = useState(false)
  const flagCounts = value.flags.reduce<Record<string, number>>((counts, flag) => { counts[flag.type] = (counts[flag.type] ?? 0) + 1; return counts }, {})
  return <div className="space-y-4 text-sm">
    <div className="flex flex-wrap items-center gap-3"><strong className="text-3xl tabular-nums">{value.score}<span className="text-base font-normal text-muted-foreground">/100</span></strong><IntegrityBadge value={value} /></div>
    <dl className="space-y-3"><Field label="Telemetry">{value.telemetry_status === 'recorded' ? 'Opening event recorded' : 'Not enough data'}</Field><Field label="Focus departures">{value.focus_losses}</Field><Field label="Deductions">{Object.entries(value.penalties).filter(([, n]) => n !== 0).map(([key, n]) => `${humanize(key)} −${n}`).join(' · ') || 'No deductions'}</Field></dl>
    <p className="flex items-start gap-2 text-xs text-muted-foreground"><WorkspaceIcon name="info" />{value.telemetry_status === 'recorded' ? 'An opening event was received; activity delivery may still be incomplete.' : 'Telemetry is incomplete or missing. The numeric score is not a clean result.'}</p>
    <div>{value.flags.length > 0 && <p className="mb-2 text-xs text-muted-foreground">Derived flag counts: {Object.entries(flagCounts).map(([type, count]) => `${humanize(type)}: ${count}`).join(' · ')}</p>}<Button variant="outline" size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><WorkspaceIcon name="arrow" className={expanded ? 'rotate-90' : ''} />Activity flags ({value.flags.length})</Button>{expanded && <ul className="mt-3 max-h-64 space-y-3 overflow-y-auto">{value.flags.length ? value.flags.map((flag, i) => <li key={i} className="space-y-1"><p>{flag.evidence} · −{flag.penalty}</p><ReportTime value={flag.at} /></li>) : <li>No activity flags recorded.</li>}</ul>}</div>
    <p className="flex items-start gap-2 text-xs text-muted-foreground"><WorkspaceIcon name="info" />Observed activity supports review; it is not proof of cheating. This score reflects current lab activity, not a submission-time snapshot.</p>
  </div>
}
function Accepted({ value }: { value: AcceptedSubmission | null }) {
  return value ? <div className="space-y-3"><dl className="space-y-3"><Field label="Version">v{value.version}</Field><Field label="Saved"><ReportTime value={value.submitted_at} /></Field><Field label="Status"><FinalBadge value={value} /></Field><Field label="Tests">{value.execution.passed}/{value.execution.total} passed · {value.execution.score}%</Field></dl><SubmittedCodeLink id={value.submission_id} /></div> : <FinalBadge value={null} />
}
export function StudentReportPage() {
  const { courseId = '', studentId = '' } = useParams()
  const { data, error, retry } = useReport(`/api/courses/${encodeURIComponent(courseId)}/students/${encodeURIComponent(studentId)}/report`, studentReport)
  return <section className="mx-auto max-w-5xl space-y-6 p-6"><Link className="text-sm underline" to={`/courses/${courseId}`}>Back to course</Link><h1 className="text-2xl font-semibold">Student course report</h1>{(!data || error) && <ReportState error={error} retry={retry} />}{data && <><h2 className="text-xl">{data.student.full_name || data.student.email}</h2><Button variant="outline" onClick={retry}>Refresh report</Button>{data.labs.length === 0 && <p>No labs or recorded activity in this course.</p>}{data.labs.map(lab => <article key={lab.lab_id} className="space-y-4 rounded-xl border bg-card p-5"><h3 className="text-lg font-semibold">{lab.title}</h3><p className="text-sm">{lab.practice_attempt_count} practice attempts · {lab.accepted_submission_count} saved submissions · {lab.remaining_submissions === null ? 'Unlimited remaining' : `${lab.remaining_submissions} remaining`} (limit: {lab.max_submissions ?? 'Unlimited'})</p><Accepted value={lab.accepted_submission} /><IntegrityDetails value={lab.integrity} /><Link className="inline-block text-sm underline" to={`/labs/${lab.lab_id}/report`}>View lab timeline and earlier versions</Link></article>)}</>}</section>
}
export function SubmittedCodePage() {
  const { submissionId = '' } = useParams()
  const location = useLocation()
  const candidate = location.state?.returnTo
  const returnTo = typeof candidate === 'string' && /^\/(?:labs\/[^/?#]+\/report|courses\/[^/?#]+\/students\/[^/?#]+\/report)(?:\?[^#]*)?$/.test(candidate) ? candidate : null
  const { data, error, retry } = useReport(`/api/submissions/${encodeURIComponent(submissionId)}`, submittedCode)
  return <section className="mx-auto max-w-6xl space-y-5 p-6"><header className="sticky top-0 z-10 -mx-6 flex flex-wrap items-center gap-4 border-b bg-background px-6 py-3"><Link className={buttonVariants({ variant: 'outline' })} to={returnTo ?? (data ? `/labs/${data.lab_id}/report` : '/courses')}>← Back to {returnTo?.startsWith('/courses/') ? 'student report' : data || returnTo ? 'lab report' : 'courses'}</Link><h1 className="text-2xl font-semibold">Submitted code</h1></header>{(!data || error) && <ReportState error={error} retry={retry} />}{data && <><p className="font-medium">{reviewLabel(data)}</p><p>Version {data.version} · {fullTimestamp(data.submitted_at)}</p><p className="break-all font-mono text-xs">SHA-256: {data.code_sha256}</p><textarea aria-label="Read-only submitted Python code" readOnly value={data.code} spellCheck={false} className="min-h-96 w-full whitespace-pre rounded-lg border bg-card p-4 font-mono text-sm" /><h2 className="font-semibold">Verified test results</h2><div className="h-96"><ExecutionOutput result={data.execution} /></div></>}</section>
}
export function LabReportPage() {
  const { id = '' } = useParams()
  return <LabReportView key={id} id={id} />
}
function RefreshStatus({ refreshing, updatedAt }: { refreshing: boolean; updatedAt: number | null }) {
  const [now, setNow] = useState(Date.now)
  const [hidden, setHidden] = useState(document.hidden)
  useEffect(() => {
    const visibility = () => { setHidden(document.hidden); setNow(Date.now()) }
    document.addEventListener('visibilitychange', visibility)
    const timer = window.setInterval(() => { if (!document.hidden) setNow(Date.now()) }, 1000)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', visibility) }
  }, [])
  const text = hidden ? 'Updates paused' : refreshing ? 'Updating…' : updatedAt ? `Updated ${Math.max(0, Math.floor((now - updatedAt) / 1000))}s ago` : 'Waiting for report'
  return <ControlTooltip label="Updates every ten seconds while visible."><span tabIndex={0} className="inline-flex items-center gap-2 rounded px-1 text-xs text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"><WorkspaceIcon name={hidden ? 'info' : refreshing ? 'play' : 'check'} /><span aria-live="off">{text}</span><span role="status" className="sr-only">{hidden ? 'Automatic report updates paused while this tab is hidden.' : ''}</span></span></ControlTooltip>
}
function LabReportView({ id }: { id: string }) {
  const { data, error, retry, refreshing, updatedAt } = useReport(`/api/labs/${encodeURIComponent(id)}/report`, labReport, true)
  return <section className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-xl font-semibold">{data?.title || 'Lab'} — activity and submissions</h1><p className="mt-1 text-sm text-muted-foreground">Review submissions and current lab activity.</p></div><div className="flex flex-wrap items-center gap-3"><RefreshStatus refreshing={refreshing} updatedAt={updatedAt} /><Button variant="outline" size="sm" disabled={refreshing} onClick={retry}>Refresh report</Button></div></header>
    {error && <ReportState error={error} retry={retry} />}
    {!data && !error && <div aria-busy="true"><LoadingStatus>Loading report…</LoadingStatus><div aria-hidden="true" className="mt-3 divide-y border-y">{Array.from({ length: 5 }, (_, i) => <div key={i} className="flex gap-6 py-5"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-8 w-1/4" /><Skeleton className="h-8 w-1/4" /></div>)}</div></div>}
    {data && <LabStudentList data={data} />}
  </section>
}
function PageControls({ page, pages, onChange }: { page: number; pages: number; onChange: (value: number) => void }) {
  if (pages <= 1) return null
  return <div className="flex items-center gap-3"><Button size="sm" variant="outline" disabled={page === 0} onClick={() => onChange(page - 1)}>Previous</Button><span className="text-xs tabular-nums text-muted-foreground">Page {page + 1} of {pages}</span><Button size="sm" variant="outline" disabled={page + 1 >= pages} onClick={() => onChange(page + 1)}>Next</Button></div>
}
function pageIndex(value: string | null) {
  const number = Number(value)
  return Number.isSafeInteger(number) && number >= 0 ? number : 0
}
function PagedItems<T>({ items, render, empty, pageKey, getDate, compact = false }: { items: T[]; render: (item: T) => ReactNode; empty: string; pageKey: string; getDate: (item: T) => string; compact?: boolean }) {
  const [params, setParams] = useSearchParams()
  const requested = pageIndex(params.get(pageKey))
  function setPage(page: number) { setParams(previous => { const next = new URLSearchParams(previous); next.set(pageKey, String(page)); return next }, { replace: true, preventScrollReset: true }) }
  const pages = Math.max(1, Math.ceil(items.length / 10)), page = Math.min(requested, pages - 1)
  const visible = items.slice(page * 10, page * 10 + 10)
  const multipleDays = new Set(items.map(item => dayLabel(getDate(item)))).size > 1
  const groups = new Map<string, T[]>()
  visible.forEach(item => { const day = multipleDays ? dayLabel(getDate(item)) : ''; groups.set(day, [...(groups.get(day) ?? []), item]) })
  return <div className="space-y-3">{items.length ? [...groups].map(([day, group]) => <section key={day}>{day && <h4 className="sticky top-0 z-10 border-b bg-card py-2 text-xs font-semibold">{day}</h4>}<ul>{group.map((item, i) => <li key={i} className={compact ? 'border-b py-2 text-sm' : 'border-b py-3 text-sm'}>{render(item)}</li>)}</ul></section>) : <p className="text-sm text-muted-foreground">{empty}</p>}{pages > 1 && <PageControls page={page} pages={pages} onChange={setPage} />}</div>

}
function LabStudentList({ data }: { data: LabReport }) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? '', filter = params.get('filter') ?? 'all'
  const sort = params.get('sort') ?? 'name', descending = params.get('dir') === 'desc'
  const selectedId = params.get('student')
  const origin = useRef<HTMLElement | null>(null)
  const drawer = useRef<HTMLDivElement>(null)
  const fallback = useRef<HTMLButtonElement>(null)
  const tableScroll = useRef<HTMLDivElement>(null)
  const savedScroll = useRef(0)
  function update(values: Record<string, string | null>, replace = true) {
    setParams(previous => {
      const next = new URLSearchParams(previous)
      for (const [key, value] of Object.entries(values)) { if (value === null || value === '') next.delete(key); else next.set(key, value) }
      return next
    }, { replace, preventScrollReset: true })
  }
  const matches = reportStudents(data.students, query, filter, sort, descending)
  const pages = Math.max(1, Math.ceil(matches.length / 10)), page = Math.min(pageIndex(params.get('page')), pages - 1)
  const selected = data.students.find(student => student.student_id === selectedId)
  const selectedIndex = matches.findIndex(student => student.student_id === selectedId)
  const submitted = data.students.filter(student => student.accepted_submission).length
  function choose(id: string, trigger?: HTMLElement) {
    if (trigger) { origin.current = trigger; savedScroll.current = tableScroll.current?.scrollTop ?? 0 }
    update({ student: id, tab: null, historyPage: null, activityPage: null }, false)
  }
  function step(delta: number) {
    const next = selectedIndex + delta
    if (selectedIndex < 0 || next < 0 || next >= matches.length) return
    update({ student: matches[next].student_id, page: String(Math.floor(next / 10)), historyPage: null, activityPage: null }, false)
  }
  function sortBy(key: string) { update({ sort: key, dir: sort === key && !descending ? 'desc' : 'asc', page: null }) }
  const info = <ControlTooltip label="Activity flags support review; they are not proof of cheating."><button type="button" aria-label="About current lab integrity" className="rounded focus-visible:ring-2 focus-visible:ring-ring"><WorkspaceIcon name="info" className="size-4" /></button></ControlTooltip>
  function finalCell(student: LabReport['students'][number]) { const final = student.accepted_submission; return <span className="flex flex-wrap items-center gap-1.5">{final && <span className="text-xs font-semibold">v{final.version}</span>}<FinalBadge value={final} />{final && <span className="text-xs tabular-nums">{final.execution.score}%</span>}</span> }
  function integrityCell(student: LabReport['students'][number]) { return <span className="block space-y-1"><IntegrityBadge value={student.integrity} /><span className="block text-xs text-muted-foreground">{student.integrity.flags.length} flags · {student.integrity.telemetry_status === 'recorded' ? 'Opening event recorded' : 'Telemetry incomplete'}</span></span> }
  const rows = matches.slice(page * 10, page * 10 + 10)
  return <Sheet open={!!selectedId} onOpenChange={open => { if (!open) update({ student: null, tab: null, historyPage: null, activityPage: null }, false) }}>
    <div className="flex flex-wrap gap-2">{[{ value: 'all', label: 'Students', count: data.students.length }, { value: 'submitted', label: 'With saved submissions', count: submitted }, { value: 'pending', label: 'Without saved submissions', count: data.students.length - submitted }].map(chip => <Button ref={chip.value === 'all' ? fallback : undefined} key={chip.value} variant={filter === chip.value ? 'secondary' : 'outline'} aria-pressed={filter === chip.value} className="h-auto gap-2 px-3 py-2" onClick={() => update({ filter: chip.value, page: null })}><strong className="text-lg tabular-nums">{chip.count}</strong><span className="text-xs">{chip.label}</span></Button>)}<span className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs"><strong className="text-lg">{data.max_submissions ?? 'Unlimited'}</strong>Maximum submissions</span></div>
    <div className="flex flex-wrap items-center gap-3"><div className="relative w-full max-w-sm"><WorkspaceIcon name="search" className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input type="search" aria-label="Search students" placeholder="Name or email" value={query} onChange={event => update({ q: event.target.value, page: null })} className="h-9 pl-9 pr-9" />{query && <ControlTooltip label="Clear search"><Button size="icon-sm" variant="ghost" aria-label="Clear search" className="absolute right-0.5 top-0.5" onClick={() => update({ q: null, page: null })}><WorkspaceIcon name="close" /></Button></ControlTooltip>}</div><SelectControl label="Show students" options={reportFilters} value={filter} onChange={value => update({ filter: value, page: null })} /></div>
    {!matches.length ? <div className="border-y py-10 text-center"><p className="text-sm text-muted-foreground">{data.students.length ? 'No students match your filters' : 'No students enrolled yet'}</p>{data.students.length > 0 && <Button variant="outline" size="sm" className="mt-3" onClick={() => update({ q: null, filter: null, page: null })}>Clear filters</Button>}</div> : <section aria-label="Student report list">
      <div ref={tableScroll} className="hidden max-h-[55dvh] overflow-auto border-y lg:block"><table aria-label="Student activity and submissions" className="w-full text-left text-sm"><thead className="sticky top-0 z-10 bg-card text-foreground"><tr>{[{ key: 'name', label: 'Student' }, { key: 'final', label: 'Latest final' }, { key: 'practice', label: 'Practice runs' }, { key: 'integrity', label: 'Current lab integrity' }].map(column => <th key={column.key} scope="col" className={`border-b px-4 py-3 font-semibold ${column.key === 'practice' ? 'text-right' : ''}`} aria-sort={sort === column.key ? descending ? 'descending' : 'ascending' : 'none'}><div className="inline-flex items-center gap-2"><button className="rounded hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={() => sortBy(column.key)}>{column.label}<span aria-hidden="true"> {sort === column.key ? descending ? '↓' : '↑' : '↕'}</span></button>{column.key === 'integrity' && info}</div></th>)}<th scope="col" className="px-3"><span className="sr-only">Review</span></th></tr></thead><tbody>{rows.map(student => <tr key={student.student_id} tabIndex={0} aria-haspopup="dialog" aria-label={`Review ${student.full_name || student.email}`} className="cursor-pointer border-b last:border-0 hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring" onClick={event => choose(student.student_id, event.currentTarget)} onKeyDown={event => { if (event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) { event.preventDefault(); choose(student.student_id, event.currentTarget) } }}>
        <td className="max-w-64 px-4 py-3"><p className="break-words font-medium">{student.full_name || student.email}</p>{student.full_name && <p className="break-all text-xs text-muted-foreground">{student.email}</p>}{!student.enrolled && <span className="text-xs text-muted-foreground">Historical student</span>}</td><td className="px-4 py-3">{finalCell(student)}</td><td className="px-4 py-3 text-right tabular-nums">{student.practice_attempt_count}</td><td className="px-4 py-3">{integrityCell(student)}</td><td className="px-3"><button tabIndex={-1} aria-label={`Review ${student.full_name || student.email}`} className="rounded focus-visible:ring-2 focus-visible:ring-ring"><WorkspaceIcon name="arrow" /></button></td>
      </tr>)}</tbody></table></div>
      <div className="divide-y border-y lg:hidden">{rows.map(student => <button key={student.student_id} className="flex w-full items-center justify-between gap-3 px-2 py-4 text-left hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Review ${student.full_name || student.email}`} onClick={event => choose(student.student_id, event.currentTarget)}><span className="min-w-0 space-y-2"><span className="block break-words font-medium">{student.full_name || student.email}</span>{student.full_name && <span className="block break-all text-xs text-muted-foreground">{student.email}</span>}<span className="block">{finalCell(student)}</span><span className="block">{integrityCell(student)}</span><span className="block text-xs text-muted-foreground">{student.practice_attempt_count} practice runs</span></span><WorkspaceIcon name="arrow" /></button>)}</div>
    </section>}
    <footer className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs tabular-nums text-muted-foreground">{matches.length ? `${page * 10 + 1}–${Math.min(page * 10 + 10, matches.length)} of ${matches.length} students` : '0 students'}</p><PageControls page={page} pages={pages} onChange={value => update({ page: String(value) })} /></footer>
    <SheetContent ref={drawer} initialFocus={drawer} tabIndex={-1} side="right" overlayClassName="bg-overlay/40 supports-backdrop-filter:backdrop-blur-none motion-reduce:transition-none" className="data-[side=right]:w-full data-[side=right]:sm:max-w-3xl motion-reduce:transition-none" finalFocus={() => { if (tableScroll.current) tableScroll.current.scrollTop = savedScroll.current; return origin.current?.isConnected ? origin.current : fallback.current }} onKeyDown={event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.target !== event.currentTarget && (event.target as HTMLElement).closest('input,textarea,[contenteditable="true"],[role="combobox"],[role="listbox"],[role="option"],[role="menuitem"]')) return
      if (event.key.toLowerCase() === 'j') { event.preventDefault(); step(1) }
      if (event.key.toLowerCase() === 'k') { event.preventDefault(); step(-1) }
    }}>
      <SheetHeader className="shrink-0 border-b pr-14"><SheetTitle>{selected?.full_name || selected?.email || 'Student details'}</SheetTitle><SheetDescription className="break-words">{selected?.full_name && <span className="block break-all">{selected.email}</span>}{data.title}<span className="mt-1 block text-xs">Times shown in {Intl.DateTimeFormat().resolvedOptions().timeZone}</span></SheetDescription>{selected && <div className="flex flex-wrap gap-2"><FinalBadge value={selected.accepted_submission} /><IntegrityBadge value={selected.integrity} /></div>}<div className="flex items-center gap-2"><ControlTooltip label="Previous student (K)"><Button size="sm" variant="outline" disabled={selectedIndex <= 0} onClick={() => step(-1)}><WorkspaceIcon name="back" />Previous student</Button></ControlTooltip><ControlTooltip label="Next student (J)"><Button size="sm" variant="outline" disabled={selectedIndex < 0 || selectedIndex >= matches.length - 1} onClick={() => step(1)}>Next student<WorkspaceIcon name="arrow" /></Button></ControlTooltip></div></SheetHeader>
      {selected ? <StudentLabDetails key={selected.student_id} student={selected} /> : <p className="p-5 text-sm text-muted-foreground">This student is no longer included in the report.</p>}
    </SheetContent>
  </Sheet>
}
function StudentLabDetails({ student }: { student: LabReport['students'][number] }) {
  const [params, setParams] = useSearchParams()
  const tab = ['overview', 'submissions', 'activity'].includes(params.get('tab') ?? '') ? params.get('tab')! : 'overview'
  const historyFilter = params.get('historyFilter') ?? 'all', activityFilter = params.get('activityFilter') ?? 'all'
  function update(values: Record<string, string>) { setParams(previous => { const next = new URLSearchParams(previous); Object.entries(values).forEach(([key, value]) => next.set(key, value)); return next }, { replace: true, preventScrollReset: true }) }
  const tabClass = 'border-b-2 border-transparent px-3 py-3 text-sm text-muted-foreground data-[active]:border-primary data-[active]:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
  const submissions = [...student.submissions].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
  const history = submissions.filter(s => historyFilter === 'all' || s.kind === historyFilter)
  const events = [...student.events].sort((a, b) => b.received_at.localeCompare(a.received_at) || b.event_id.localeCompare(a.event_id))
  const activity = events.filter(e => activityFilter === 'all' || eventGroup(e.type) === activityFilter)
  return <Tabs.Root value={tab} onValueChange={value => update({ tab: String(value) })} className="flex min-h-0 flex-1 flex-col">
    <Tabs.List aria-label="Student report sections" className="shrink-0 border-b px-2"><Tabs.Tab value="overview" className={tabClass}>Overview</Tabs.Tab><Tabs.Tab value="submissions" className={tabClass}>Submissions ({submissions.length})</Tabs.Tab><Tabs.Tab value="activity" className={tabClass}>Activity ({events.length})</Tabs.Tab></Tabs.List>
    <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-5">
      <Tabs.Panel value="overview" className="space-y-4 outline-none"><section className="space-y-4 rounded-lg border bg-card p-4"><h3 className="font-semibold">Latest submission</h3><Accepted value={student.accepted_submission} /><dl className="space-y-3"><Field label="Attempts">{student.practice_attempt_count} practice attempts · {student.accepted_submission_count} saved submissions · {student.remaining_submissions === null ? 'Unlimited remaining' : `${student.remaining_submissions} remaining`}</Field><Field label="Earliest perfect execution">{student.first_pass_at ? <ReportTime value={student.first_pass_at} /> : 'None recorded'}</Field></dl>{!student.enrolled && <p className="text-xs text-muted-foreground">Historical student — no longer enrolled</p>}</section><section className="space-y-4 rounded-lg border bg-card p-4"><h3 className="font-semibold">Integrity</h3><IntegrityDetails value={student.integrity} /></section></Tabs.Panel>
      <Tabs.Panel value="submissions" className="space-y-4 outline-none"><h3 className="font-semibold">Practice and final history</h3>
        <div role="group" aria-label="Filter submissions" className="flex flex-wrap gap-1">{[['all', 'All'], ['final', 'Finals'], ['practice', 'Practice']].map(([value, label]) => <Button size="sm" key={value} variant={historyFilter === value ? 'secondary' : 'ghost'} aria-pressed={historyFilter === value} onClick={() => update({ historyFilter: value, historyPage: '0' })}>{label} ({value === 'all' ? submissions.length : submissions.filter(s => s.kind === value).length})</Button>)}</div>
        {submissions.length > 0 && <figure className="rounded border p-3"><figcaption className="mb-2 text-xs text-muted-foreground">Test score sequence · oldest to newest · derived from loaded executions</figcaption><div className="flex items-end gap-1 overflow-x-auto">{[...submissions].reverse().map(item => <ControlTooltip key={item.id} label={`${fullTimestamp(item.created_at)} · ${item.score}%`}><span tabIndex={0} className="flex h-12 w-7 shrink-0 items-end rounded bg-muted focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${item.score}% on ${fullTimestamp(item.created_at)}`}><span className="w-full rounded-t bg-primary/50" style={{ height: `${item.score}%` }} /><span className="sr-only">{item.score}%</span></span></ControlTooltip>)}</div></figure>}
        <PagedItems pageKey="historyPage" items={history} getDate={item => item.created_at} empty="No executions match this filter." render={item => <div className={`space-y-2 ${item.kind === 'final' ? 'border-l-2 border-primary pl-3' : ''}`}><div className="flex flex-wrap items-center justify-between gap-2"><ReportBadge icon={item.kind === 'final' ? 'code' : 'play'}>{item.kind === 'final' ? `Final v${item.version}` : 'Practice'}</ReportBadge><ReportTime value={item.created_at} /></div><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><span className="text-sm tabular-nums">Score <strong>{item.score}%</strong></span><span className="text-sm tabular-nums">{item.passed}/{item.total} tests passed</span><ReportBadge icon={item.status === 'ok' ? 'check' : 'info'}>{executionLabel(item.status)}</ReportBadge>{item.kind === 'final' && <ReportBadge icon={item.status === 'ok' && item.total > 0 && item.passed === item.total ? 'check' : 'info'}>{item.status === 'ok' && item.total > 0 && item.passed === item.total ? 'Tests passed' : 'Pending teacher review'}</ReportBadge>}</div>{item.kind === 'final' && <SubmittedCodeLink id={item.id} />}</div>} />
      </Tabs.Panel>
      <Tabs.Panel value="activity" className="space-y-3 outline-none"><h3 className="font-semibold">Event timeline</h3><p className="text-xs text-muted-foreground">Newest first. Timestamps reflect server receipt.</p><div role="group" aria-label="Filter activity" className="flex flex-wrap gap-1">{[['all', 'All'], ['flags', 'Flags only'], ['runs', 'Runs'], ['focus', 'Focus']].map(([value, label]) => <Button key={value} size="sm" variant={activityFilter === value ? 'secondary' : 'ghost'} aria-pressed={activityFilter === value} onClick={() => update({ activityFilter: value, activityPage: '0' })}>{label} ({value === 'all' ? events.length : events.filter(e => eventGroup(e.type) === value).length})</Button>)}</div><p className="text-xs text-muted-foreground">Flag events: blocked pastes and large insertions. Integrity flags are listed in Overview.</p>
        <PagedItems pageKey="activityPage" compact items={activity} getDate={event => event.received_at} empty="No events match this filter." render={event => <div className={`flex items-start justify-between gap-3 ${eventGroup(event.type) === 'flags' ? 'border-l-2 border-warning pl-2' : ''}`}><div className="flex min-w-0 items-start gap-2"><WorkspaceIcon name={eventGroup(event.type) === 'runs' ? 'play' : event.type === 'lab_opened' ? 'book' : eventGroup(event.type) === 'flags' ? 'info' : 'arrow'} className="mt-0.5 size-4 text-muted-foreground" /><div><p className="text-sm">{eventLabel(event.type)}{eventGroup(event.type) === 'flags' && <span className="ml-2 text-xs text-muted-foreground">Flag event</span>}</p>{typeof event.payload.chars === 'number' && <p className="text-xs text-muted-foreground">{event.payload.chars} characters</p>}</div></div><ReportTime value={event.received_at} /></div>} />
      </Tabs.Panel>
    </div>
  </Tabs.Root>
}
