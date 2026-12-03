import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { ControlTooltip } from '@/components/control-tooltip'
import { WorkspaceIcon } from '@/components/workspace-icon'
export function LabToolbar({ ready, storageError, remaining, assistantOpen, toggleAssistant, student }: { ready: boolean; storageError: string; remaining?: number | null; assistantOpen: boolean; toggleAssistant: () => void; student: boolean }) {
  useEffect(() => {
    if (!student) return
    const keydown = (event: KeyboardEvent) => {
      if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyJ' && !event.repeat && !event.isComposing) { event.preventDefault(); toggleAssistant() }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [student, toggleAssistant])
  return <>
    <ControlTooltip label={storageError || (ready ? 'Your draft is saved in this browser on this device, not on the server.' : 'Loading the local draft and editor.')}>
      <span tabIndex={0} role="status" aria-label={storageError ? 'Draft not saved' : ready ? 'Saved locally' : 'Loading draft'} className="flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs text-muted-foreground hover:bg-muted"><WorkspaceIcon name={storageError ? 'warning' : ready ? 'check' : 'info'} /><span className="hidden xl:inline">{storageError ? 'Not saved' : ready ? 'Saved locally' : 'Loading…'}</span></span>
    </ControlTooltip>
    {student && remaining !== undefined && <ControlTooltip label={remaining === null ? 'Unlimited saved final submissions. Practice runs do not consume slots.' : `${remaining} saved final submission slots remaining. Practice runs do not consume slots.`}><span tabIndex={0} className="hidden shrink-0 rounded border px-2 py-1 text-xs text-muted-foreground hover:bg-muted sm:inline">{remaining === null ? 'Unlimited' : `${remaining} left`}</span></ControlTooltip>}
    {student && <ControlTooltip label="Toggle assistant (Alt+Shift+J)"><Button aria-label="Assistant" aria-pressed={assistantOpen} aria-keyshortcuts="Alt+Shift+J" variant={assistantOpen ? 'default' : 'ghost'} size="sm" className={assistantOpen ? 'bg-primary text-primary-foreground' : ''} onClick={toggleAssistant}><WorkspaceIcon name="chat" /><span className="hidden sm:inline">Assistant</span></Button></ControlTooltip>}
  </>
}
