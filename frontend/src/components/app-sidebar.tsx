import { ThemePreviewSwitcher } from '@/components/dev/ThemePreviewSwitcher'
import { ControlTooltip } from '@/components/control-tooltip'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { setThemeSettings, useThemeSettings, type Mode } from '@/lib/theme'
import { BrandIcon } from "@/components/brand-icon";
import { Notice } from "@/components/ui/notice";
import { Spinner } from "@/components/ui/spinner";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { WorkspaceIcon } from "@/components/workspace-icon";

export function AppSidebar() {
  const { profile } = useAuth();
  const themeSettings = useThemeSettings();
  const { setOpenMobile, state, isMobile, toggleSidebar } = useSidebar();
  const { pathname } = useLocation();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const name = profile?.full_name || profile?.email || "Account";
  const initials = (profile?.full_name || profile?.email || "S")
    .split(/[\s@]+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const items = [
    { to: "/courses", label: "My courses", icon: "book" as const },
    ...(profile?.role === "teacher"
      ? [{ to: "/courses/new", label: "Create course", icon: "add" as const }]
      : []),
  ];
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-(--header-height) shrink-0 justify-center gap-0 border-b px-3 py-0 group-data-[collapsible=icon]:px-1">
        {state === 'collapsed' && !isMobile ? (
          <ControlTooltip side="right" label="Expand sidebar (Ctrl/Cmd+B)"><Button variant="ghost" size="icon" aria-label="Expand sidebar" title="Expand sidebar" onClick={toggleSidebar} className="group/expand relative size-10">
            <BrandIcon className="size-8 group-hover/expand:opacity-0 group-focus-visible/expand:opacity-0" />
            <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/expand:opacity-100 group-focus-visible/expand:opacity-100"><WorkspaceIcon name="arrow" className="size-5" /></span>
          </Button></ControlTooltip>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="flex h-10 min-w-0 items-center gap-2">
              <span className="flex size-10 shrink-0 items-center justify-center"><BrandIcon className="size-8" /></span>
              <span className="text-xl font-semibold leading-6">Seekhein<span className="text-primary">.</span></span>
            </div>
            <ControlTooltip side="right" label="Collapse sidebar (Ctrl/Cmd+B)"><SidebarTrigger className="size-10 [&_svg]:size-5" aria-label="Collapse sidebar" /></ControlTooltip>
          </div>
        )}
      </SidebarHeader>
      <SidebarContent className="px-3 pt-3 group-data-[collapsible=icon]:px-1">
        <p className="group-data-[collapsible=icon]:invisible h-4 mb-2 px-3 text-xs font-medium text-muted-foreground">
          {profile?.role === "teacher" ? "Teaching" : "Learning"}
        </p>
        <nav aria-label="Workspace navigation" className="space-y-1">
          {items.map((item) => {
            const active =
              item.to === "/courses"
                ? pathname !== "/courses/new"
                : pathname === item.to;
            return (
              <ControlTooltip disabled={state !== 'collapsed' || isMobile} key={item.to} side="right" label={item.label}><Link
                aria-label={item.label}
                to={item.to}
                onClick={() => setOpenMobile(false)}
                aria-current={active ? "page" : undefined}
                className={`relative group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 flex h-10 items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${active ? "border-transparent text-sidebar-accent-foreground hover:bg-muted" : "border-transparent text-sidebar-foreground hover:bg-muted"}`}
              >
                {active && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-primary" />}
                <WorkspaceIcon name={item.icon} className="size-5" />
                <span className="group-data-[collapsible=icon]:sr-only">{item.label}</span>
              </Link></ControlTooltip>
            );
          })}
        </nav>
      </SidebarContent>
      <SidebarFooter className="gap-2 border-t px-3 py-3 group-data-[collapsible=icon]:px-1">
        {/* TEMPORARY: remove after choosing a theme */}
        {import.meta.env.DEV && <ThemePreviewSwitcher />}
        <DropdownMenu open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
          <ControlTooltip disabled={state !== 'collapsed' || isMobile} side="right" label={`${name} · ${profile?.role === 'teacher' ? 'Teacher' : 'Student'} account`}>
            <DropdownMenuTrigger render={<Button variant="ghost" className="h-10 w-full justify-start gap-2 rounded-lg px-0" aria-label="Account menu" />}>
              <span className="flex size-10 shrink-0 items-center justify-center"><span className="flex size-9 items-center justify-center rounded-full border bg-card text-xs font-medium" aria-hidden="true">{initials}</span></span>
              <span className="min-w-0 flex-1 text-left group-data-[collapsible=icon]:hidden"><span className="block truncate text-sm">{name}</span><span className="block text-xs font-normal text-muted-foreground">{profile?.role === 'teacher' ? 'Teacher Account' : 'Student Account'}</span></span>
              <WorkspaceIcon name="arrow" className={`mr-1 size-5 transition-transform duration-200 ease-out motion-reduce:transition-none group-data-[collapsible=icon]:hidden ${accountMenuOpen ? "-rotate-90" : "rotate-90"}`} />
            </DropdownMenuTrigger>
          </ControlTooltip>
          <DropdownMenuContent side="right" align="end" className="w-56">
            <p className="px-3 py-2 text-xs text-muted-foreground">Theme</p>
            {(['light', 'dark', 'system'] as Mode[]).map(mode => <DropdownMenuItem key={mode} onClick={() => setThemeSettings({ mode })}>{themeSettings.mode === mode ? '✓ ' : ''}{mode[0].toUpperCase() + mode.slice(1)}</DropdownMenuItem>)}
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={pending} onClick={async () => {
              setPending(true); setError('');
              try { const { error } = await supabase.auth.signOut(); if (error) setError(error.message); }
              catch { setError('Unable to sign out. Try again.'); }
              finally { setPending(false); }
            }}>{pending ? <Spinner /> : <WorkspaceIcon name="logout" className="size-5" />}{pending ? 'Signing out…' : 'Sign out'}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {error && <Notice tone="error" title="Could not sign out">{error}</Notice>}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
