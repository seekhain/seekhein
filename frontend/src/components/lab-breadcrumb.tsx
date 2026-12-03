import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { coursesApi } from '@/lib/courses'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { WorkspaceIcon } from '@/components/workspace-icon'
import { ControlTooltip } from '@/components/control-tooltip'
export function LabBreadcrumb({ courseId, labId }: { courseId?: string; labId: string }) {
  const [data, setData] = useState<{ course: string; lab: string }>({ course: '', lab: '' })
  useEffect(() => {
    const request = new AbortController()
    async function load() {
      try {
        if (courseId) {
          const course = await coursesApi.get(courseId, request.signal)
          const lab = course.labs.find(l => l.id === labId)
          if (!request.signal.aborted) setData({ course: course.title, lab: lab?.title ?? '' })
        } else {
          const lab = await api<{ title: string }>(`/api/labs/${encodeURIComponent(labId)}`, { signal: request.signal })
          if (!request.signal.aborted) setData({ course: '', lab: lab.title })
        }
      } catch { /* Keep navigation available while resource errors appear in the page. */ }
    }
    void load(); return () => request.abort()
  }, [courseId, labId])
  const path = courseId ? `/courses/${courseId}` : '/courses'
  return <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-2">
    <ControlTooltip label={courseId ? 'Back to course' : 'All courses'}><Button nativeButton={false} render={<Link to={path} />} variant="ghost" size="icon-sm" aria-label="Back to course"><WorkspaceIcon name="back" /></Button></ControlTooltip>
    {data.course && <><ControlTooltip label={data.course}><Link to={path} className="hidden min-w-0 max-w-48 truncate rounded px-2 py-1 text-sm hover:bg-muted lg:block">{data.course}</Link></ControlTooltip><span aria-hidden="true" className="hidden text-muted-foreground lg:block">›</span></>}
    <ControlTooltip label={data.lab || 'Loading lab'}><span tabIndex={0} aria-current="page" className="min-w-0 truncate rounded px-1 py-1 text-sm hover:bg-muted">{data.lab || 'Loading lab…'}</span></ControlTooltip>
  </nav>
}
