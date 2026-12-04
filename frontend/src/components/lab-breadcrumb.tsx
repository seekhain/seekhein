import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { coursesApi } from '@/lib/courses'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { WorkspaceIcon } from '@/components/workspace-icon'
import { ControlTooltip } from '@/components/control-tooltip'
export function LabBreadcrumb({ courseId, labId, report = false, upload = false, preview = false }: { courseId?: string; labId: string; report?: boolean; upload?: boolean; preview?: boolean }) {
  const [data, setData] = useState<{ course: string; lab: string; courseId?: string }>({ course: '', lab: '' })
  useEffect(() => {
    const request = new AbortController()
    async function load() {
      try {
        if (courseId) {
          const course = await coursesApi.get(courseId, request.signal)
          const lab = course.labs.find(l => l.id === labId)
          if (!request.signal.aborted) setData({ course: course.title, lab: upload ? 'Upload lab' : lab?.title ?? '' })
        } else {
          const lab = await api<{ title: string; course_id?: string }>(`/api/labs/${encodeURIComponent(labId)}`, { signal: request.signal })
          if (!request.signal.aborted) setData({ course: '', lab: lab.title, courseId: lab.course_id })
          if (report && lab.course_id) {
            const course = await coursesApi.get(lab.course_id, request.signal)
            if (!request.signal.aborted) setData({ course: course.title, lab: lab.title, courseId: lab.course_id })
          }
        }
      } catch { /* Keep navigation available while resource errors appear in the page. */ }
    }
    void load(); return () => request.abort()
  }, [courseId, labId, report, upload])
  const selectedCourse = courseId ?? data.courseId
  const path = selectedCourse ? `/courses/${selectedCourse}` : '/courses'
  const backLabel = preview ? 'Back to lab management' : report ? 'Back to lab' : 'Back to course'
  const backPath = preview ? (courseId ? `/courses/${courseId}/labs/${labId}` : `/labs/${labId}`) : report ? `/labs/${labId}` : path
  return <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-2">
    <ControlTooltip label={backLabel}><Button nativeButton={false} render={<Link to={backPath} />} variant="ghost" size="icon-sm" aria-label={backLabel}><WorkspaceIcon name="back" /></Button></ControlTooltip>
    {data.course && <><Link to={path} className="hidden min-w-0 max-w-48 truncate rounded px-2 py-1 text-sm hover:bg-muted lg:block">{data.course}</Link><span aria-hidden="true" className="hidden text-muted-foreground lg:block">›</span></>}
    <span tabIndex={0} aria-current={report ? undefined : "page"} className="min-w-0 truncate rounded px-1 py-1 text-sm hover:bg-muted">{report ? <Link to={`/labs/${labId}`}>{data.lab || 'Loading lab…'}</Link> : data.lab || 'Loading lab…'}</span>
    {report && <><span aria-hidden="true" className="text-muted-foreground">›</span><span aria-current="page" className="text-sm">Reports</span></>}
  </nav>
}
