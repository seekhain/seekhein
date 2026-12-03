import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { ControlTooltip } from '@/components/control-tooltip'
import { WorkspaceIcon } from '@/components/workspace-icon'
import { buttonVariants } from '@/components/ui/button'
import type { IntegritySummary, AcceptedSubmission } from '@/lib/submission-contract'
import { fullTimestamp, relativeTimestamp, integrityPresentation } from '@/lib/report-presentation'

export function ReportBadge({ children, icon = 'info', tone = 'neutral' }: { children: ReactNode; icon?: 'info' | 'check' | 'shield' | 'code' | 'play'; tone?: 'neutral' | 'success' | 'warning' }) {
  return <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${tone === 'success' ? 'bg-success/10 text-success' : tone === 'warning' ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground'}`}><WorkspaceIcon name={icon} className="size-3.5" />{children}</span>
}
export function IntegrityBadge({ value }: { value: IntegritySummary }) {
  const style = integrityPresentation(value)
  return <ReportBadge icon={style.icon} tone={style.tone}>{style.label} · {value.score}/100</ReportBadge>
}
export function FinalBadge({ value }: { value: AcceptedSubmission | null }) {
  if (!value) return <ReportBadge>Not submitted</ReportBadge>
  const passed = value.submission_status !== 'pending_review'
  return <ReportBadge icon={passed ? 'check' : 'info'} tone={passed ? 'success' : 'neutral'}>{passed ? 'Tests passed' : 'Pending teacher review'}</ReportBadge>
}
export function ReportTime({ value }: { value: string }) {
  return <ControlTooltip label={fullTimestamp(value)}><time tabIndex={0} dateTime={value} className="rounded text-xs text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{relativeTimestamp(value)}</time></ControlTooltip>
}
export function SubmittedCodeLink({ id }: { id: string }) {
  const location = useLocation()
  return <Link className={buttonVariants({ size: 'sm', variant: 'outline' })} to={`/submissions/${id}`} state={{ returnTo: location.pathname + location.search }}><WorkspaceIcon name="code" />View submitted code</Link>
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm"><dt className="text-muted-foreground">{label}</dt><dd className="font-medium">{children}</dd></div>
}
