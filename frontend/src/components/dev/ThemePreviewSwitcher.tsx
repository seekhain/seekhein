// TEMPORARY: remove after theme is chosen
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { themes, setThemeSettings, useThemeSettings, useTheme, toggleTheme, getThemeSettings, type Palette, type Mode } from '@/lib/theme'
export function ThemePreviewSwitcher() {
  const settings = useThemeSettings()
  const mode = useTheme()
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if (event.code === 'KeyT') {
        event.preventDefault()
        const keys = Object.keys(themes) as Palette[]
        setThemeSettings({ theme: keys[(keys.indexOf(getThemeSettings().theme) + 1) % keys.length] })
      } else if (event.code === 'KeyM') { event.preventDefault(); toggleTheme() }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  return <div className="fixed bottom-16 right-3 z-[1000]">
    <DropdownMenu><DropdownMenuTrigger render={<Button size="sm" variant="outline" />}>Theme preview</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[1001] w-64">
        {(['Original', 'New'] as const).map((group, index) => <div key={group}>
          <p className="px-3 py-2 text-xs text-muted-foreground">{group}</p>
          {(Object.keys(themes) as Palette[]).slice(index ? 4 : 0, index ? undefined : 4).map(theme => <DropdownMenuItem key={theme} onClick={() => setThemeSettings({ theme })} aria-current={settings.theme === theme ? 'true' : undefined}>
            <span className="flex-1">{settings.theme === theme ? '✓ ' : ''}{themes[theme]}</span>
            <span aria-hidden="true" data-theme={theme} className={`flex gap-1 ${mode === 'dark' ? 'dark' : ''}`}>
              {['background', 'primary', 'secondary'].map(token => <span key={token} className="size-3 rounded-full border" style={{ backgroundColor: `var(--${token})` }} />)}
            </span>
          </DropdownMenuItem>)}
        </div>)}
        <DropdownMenuSeparator />
        {(['light', 'dark', 'system'] as Mode[]).map(mode => <DropdownMenuItem key={mode} onClick={() => setThemeSettings({ mode })}>{settings.mode === mode ? '✓ ' : ''}{mode[0].toUpperCase() + mode.slice(1)}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
}
