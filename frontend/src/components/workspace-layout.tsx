import { useState } from 'react'
import { Outlet, useMatch, useLocation } from 'react-router'
import { ThemeToggle } from '@/components/theme-toggle'
import { AppSidebar } from '@/components/app-sidebar'
import { LabBreadcrumb } from '@/components/lab-breadcrumb'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'

export function WorkspaceLayout() {
  const courseLab = useMatch('/courses/:courseId/labs/:id')
  const labReport = useMatch('/labs/:id/report')
  const standaloneLab = useMatch('/labs/:id')
  const { pathname } = useLocation()
  const isLab = Boolean(courseLab || standaloneLab)
  const context = pathname.includes('/report') ? 'Reports' : pathname.startsWith('/submissions/') ? 'Submitted code' : isLab ? 'Python lab' : pathname === '/courses/new' ? 'Create course' : 'Courses'
  const [sidebarChoice, setSidebarChoice] = useState<boolean | null>(() => {
    const saved = document.cookie.split('; ').find(value => value.startsWith('sidebar_state='))?.split('=')[1]
    return saved === 'true' ? true : saved === 'false' ? false : null
  })
  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null)
  return <TooltipProvider><SidebarProvider open={sidebarChoice ?? !isLab} onOpenChange={setSidebarChoice} className={isLab ? 'h-dvh overflow-hidden' : 'md:h-dvh md:overflow-hidden'}>
    <a href="#main-content" className="skip-link">Skip to main content</a>
    <AppSidebar />
    <SidebarInset className="min-w-0 bg-background">
      <header className="flex h-(--header-height) shrink-0 items-center gap-3 border-b bg-card px-4">
        <SidebarTrigger className="lg:hidden" />
        <span className="h-5 w-px bg-border lg:hidden" aria-hidden="true" />
        {labReport ? <LabBreadcrumb key={pathname} labId={labReport.params.id ?? ''} report /> : isLab ? <LabBreadcrumb key={pathname} courseId={courseLab?.params.courseId} labId={courseLab?.params.id ?? standaloneLab?.params.id ?? ''} /> : <span className="text-sm font-medium">{context}</span>}
        <div ref={setToolbar} className="ml-auto flex shrink-0 items-center gap-1" />
        <div className="shrink-0"><ThemeToggle /></div>
      </header>
      <main id="main-content" tabIndex={-1} className={`min-h-0 min-w-0 flex-1 outline-none ${isLab ? 'overflow-hidden' : 'md:overflow-auto'}`}><Outlet context={{ toolbar }} /></main>
    </SidebarInset>
  </SidebarProvider></TooltipProvider>
}
