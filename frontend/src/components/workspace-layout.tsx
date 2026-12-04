import { useState } from 'react'
import { Link, Outlet, useMatch, useLocation } from 'react-router'
import { useAuth } from '@/components/auth-provider'
import { Button } from '@/components/ui/button'
import { ControlTooltip } from '@/components/control-tooltip'
import { WorkspaceIcon } from '@/components/workspace-icon'
import { ThemeToggle } from '@/components/theme-toggle'
import { AppSidebar } from '@/components/app-sidebar'
import { LabBreadcrumb } from '@/components/lab-breadcrumb'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'

export function WorkspaceLayout() {
  const courseLab = useMatch('/courses/:courseId/labs/:id')
  const labUpload = useMatch('/courses/:courseId/labs/new')
  const labReport = useMatch('/labs/:id/report')
  const standaloneLab = useMatch('/labs/:id')
  const { pathname, search } = useLocation()
  const { profile } = useAuth()
  const studentReport = useMatch('/courses/:courseId/students/:studentId/report')
  const isLab = !labUpload && Boolean(courseLab || standaloneLab)
  const preview = isLab && profile?.role === 'teacher' && new URLSearchParams(search).get('view') === 'preview'
  const isWorkspace = isLab && (profile?.role !== 'teacher' || preview)
  const context = pathname.includes('/report') ? 'Reports' : pathname.startsWith('/submissions/') ? 'Submitted code' : isLab ? 'Python lab' : pathname === '/courses/new' ? 'Create course' : labUpload ? 'Upload lab' : 'Courses'
  const [sidebarChoice, setSidebarChoice] = useState<boolean | null>(() => {
    const saved = document.cookie.split('; ').find(value => value.startsWith('sidebar_state='))?.split('=')[1]
    return saved === 'true' ? true : saved === 'false' ? false : null
  })
  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null)
  return <TooltipProvider><SidebarProvider open={sidebarChoice ?? !isLab} onOpenChange={setSidebarChoice} className={isWorkspace ? 'h-dvh overflow-hidden' : 'md:h-dvh md:overflow-hidden'}>
    <a href="#main-content" className="skip-link">Skip to main content</a>
    <AppSidebar />
    <SidebarInset className="min-w-0 bg-background">
      <header className="flex h-(--header-height) shrink-0 items-center gap-3 border-b bg-card px-4">
        <SidebarTrigger className="lg:hidden" />
        <span className="h-5 w-px bg-border lg:hidden" aria-hidden="true" />
        {labUpload ? <LabBreadcrumb key={pathname} courseId={labUpload.params.courseId} labId="" upload /> : labReport ? <LabBreadcrumb key={pathname} labId={labReport.params.id ?? ''} report /> : isLab ? <LabBreadcrumb key={pathname} courseId={courseLab?.params.courseId} labId={courseLab?.params.id ?? standaloneLab?.params.id ?? ''} preview={preview} /> : <div className="flex min-w-0 items-center gap-2">{studentReport && <ControlTooltip label="Back to course"><Button nativeButton={false} render={<Link to={`/courses/${studentReport.params.courseId}`} />} variant="ghost" size="icon-sm" aria-label="Back to course"><WorkspaceIcon name="back" /></Button></ControlTooltip>}<span className="text-sm font-medium">{context}</span></div>}
        <>{preview && <ControlTooltip label="Test the lab without submitting a student attempt. Changes here do not edit the published starter code."><span tabIndex={0} className="shrink-0 rounded border px-2 py-1 text-xs text-muted-foreground">Teacher preview</span></ControlTooltip>}</>
        <div ref={setToolbar} className="ml-auto flex shrink-0 items-center gap-1" />
        <div className="shrink-0"><ThemeToggle /></div>
      </header>
      <main id="main-content" tabIndex={-1} className={`min-h-0 min-w-0 flex-1 outline-none ${isWorkspace ? 'overflow-hidden' : 'overflow-auto'}`}><Outlet context={{ toolbar }} /></main>
    </SidebarInset>
  </SidebarProvider></TooltipProvider>
}
