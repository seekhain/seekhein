import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { WorkspaceIcon } from '@/components/workspace-icon'
import { limitLabel, type FileCheck, type UploadField } from '@/lib/upload-file-checks'
const purposes = { instructions: 'Describe the problem students will solve.', starter: 'Provide the code students start from.', tests: 'Check submitted code with unittest.TestCase methods.', solution: 'Provide a reference solution for server validation.' }
export function UploadFileZone({ field, file, check, onChange, disabled, swapped }: { field: UploadField; file?: File; check?: FileCheck; onChange: (file?: File) => void; disabled: boolean; swapped: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [dropError, setDropError] = useState('')
  const current = check?.file === file ? check : undefined
  const warnings = [...(current?.warnings ?? []), ...(swapped ? ['Hint: Tests and Solution may be swapped. Check both files; the server makes the final check.'] : [])]
  const status = current?.error || (file ? !current ? 'Reading file…' : warnings.length ? warnings.join(' ') : 'File checks passed. Server validation still required.' : 'Choose a file or drop it here.')
  function browse() { input.current?.click() }
  function select(value?: File) { setDropError(''); onChange(value) }
  return <div className="space-y-2">
    <label id={`${field}-label`} htmlFor={field} className="font-medium capitalize">{field} <span aria-hidden="true">*</span></label>
    <p className="text-sm text-muted-foreground">{purposes[field]}</p>
    <input ref={input} id={field} name={field} type="file" className="hidden" accept={field === 'instructions' ? '.md,.markdown' : '.py'} disabled={disabled} aria-required="true" aria-describedby={`${field}-status`} onChange={event => { const selected = event.target.files?.[0]; if (selected) select(selected) }} />
    <div role="button" tabIndex={disabled ? -1 : 0} aria-disabled={disabled} aria-labelledby={`${field}-label`} aria-describedby={`${field}-status ${field}-limits`} aria-invalid={!!current?.error} className={`cursor-pointer rounded-lg border border-dashed p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${over ? 'border-primary bg-accent' : 'border-input bg-card'} ${disabled ? 'cursor-default opacity-60' : ''}`} onClick={() => { if (!disabled) browse() }} onKeyDown={event => { if (!disabled && ['Enter', ' '].includes(event.key)) { event.preventDefault(); browse() } }} onDragOver={event => { event.preventDefault(); if (!disabled) setOver(true) }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(false) }} onDrop={event => {
      event.preventDefault(); setOver(false)
      if (disabled) return
      const dropped = event.dataTransfer.files
      if (dropped.length !== 1) { setDropError('Choose one file for this field.'); return }
      // The upload builder uses this same File object from state.
      if (input.current) input.current.value = ''
      select(dropped[0])
    }}>
      <p className="flex items-center gap-2 break-all text-sm"><WorkspaceIcon name={file ? 'code' : 'add'} />{file ? file.name : 'Browse or drop a file'}</p>
      <p id={`${field}-limits`} className="mt-1 text-xs text-muted-foreground">{field === 'instructions' ? 'Markdown' : 'Python'}, up to {limitLabel(field)}{file && ` · ${(file.size / 1024).toLocaleString(undefined, { maximumFractionDigits: 1 })} KiB selected`}</p>
    </div>
    {file && <div className="flex gap-2"><Button type="button" size="sm" variant="outline" disabled={disabled} aria-label={`Replace ${field}`} onClick={browse}>Replace</Button><Button type="button" size="sm" variant="ghost" disabled={disabled} aria-label={`Remove ${field}`} onClick={() => { if (input.current) input.current.value = ''; select() }}>Remove</Button></div>}
    <div id={`${field}-status`} aria-live="polite" aria-atomic="true" className="text-sm"><p className={`flex items-start gap-2 ${current?.error || dropError ? 'text-destructive' : 'text-muted-foreground'}`}><WorkspaceIcon name={current?.error || dropError ? 'error' : file && current && !warnings.length ? 'check' : 'info'} />{dropError || status}</p></div>
  </div>
}
