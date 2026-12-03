import type { IntegritySummary, LabReport } from './submission-contract.ts'
export type ReportStudent = LabReport['students'][number]
export const reportFilters = [
  { value: 'all', label: 'All students' }, { value: 'submitted', label: 'Saved submission' },
  { value: 'pending', label: 'No saved submission' }, { value: 'review', label: 'Pending teacher review' },
  { value: 'flags', label: 'Activity flags' }, { value: 'missing', label: 'Incomplete telemetry' },
]
export function integrityPresentation(value: IntegritySummary) {
  if (value.telemetry_status !== 'recorded') return { label: 'Not enough data', tone: 'neutral' as const, icon: 'info' as const }
  return value.badge === 'green' ? { label: 'Low signals', tone: 'success' as const, icon: 'shield' as const }
    : value.badge === 'amber' ? { label: 'Needs review', tone: 'warning' as const, icon: 'info' as const }
      : { label: 'Many signals', tone: 'warning' as const, icon: 'info' as const }
}
export function humanize(value: string) { const text = value.replaceAll('_', ' '); return text.charAt(0).toUpperCase() + text.slice(1) }
export function executionLabel(status: string) {
  return ({ ok: 'Ran successfully', syntax_error: 'Syntax error', runtime_error: 'Runtime error', timeout: 'Timed out', oom: 'Memory limit reached' } as Record<string, string>)[status] ?? (humanize(status) || 'Unknown status')
}
export function eventGroup(type: string) {
  if (['paste_blocked', 'large_insert'].includes(type)) return 'flags'
  if (type === 'run') return 'runs'
  if (['window_blur', 'window_focus', 'tab_hidden', 'tab_visible'].includes(type)) return 'focus'
  return 'other'
}
export function eventLabel(type: string) {
  return ({ lab_opened: 'Lab opened', paste_blocked: 'Paste blocked', large_insert: 'Large insertion', window_blur: 'Window lost focus', window_focus: 'Window gained focus', tab_hidden: 'Tab hidden', tab_visible: 'Tab visible', run: 'Code run' } as Record<string, string>)[type] ?? humanize(type)
}
export function reportStudents(students: ReportStudent[], query: string, filter: string, sort: string, descending: boolean) {
  const result = students.filter(s => `${s.full_name ?? ''} ${s.email}`.toLowerCase().includes(query.trim().toLowerCase()) && (
    filter === 'submitted' ? !!s.accepted_submission : filter === 'pending' ? !s.accepted_submission : filter === 'review' ? s.accepted_submission?.submission_status === 'pending_review' : filter === 'flags' ? s.integrity.flags.length > 0 : filter === 'missing' ? s.integrity.telemetry_status !== 'recorded' : true))
  return result.sort((a, b) => {
    const difference = sort === 'practice' ? a.practice_attempt_count - b.practice_attempt_count : sort === 'integrity' ? a.integrity.score - b.integrity.score : sort === 'final' ? (a.accepted_submission?.execution.score ?? -1) - (b.accepted_submission?.execution.score ?? -1) : (a.full_name || a.email).localeCompare(b.full_name || b.email)
    return (descending ? -difference : difference) || a.student_id.localeCompare(b.student_id)
  })
}
export function fullTimestamp(value: string) {
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date(value))
}
export function dayLabel(value: string) { return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) }
export function relativeTimestamp(value: string, now = Date.now()) {
  const seconds = (Date.parse(value) - now) / 1000
  if (Math.abs(seconds) > 7 * 86400) return fullTimestamp(value)
  const unit = Math.abs(seconds) >= 86400 ? 'day' : Math.abs(seconds) >= 3600 ? 'hour' : 'minute'
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(Math.round(seconds / (unit === 'day' ? 86400 : unit === 'hour' ? 3600 : 60)), unit)
}
