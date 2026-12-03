import { Select } from '@base-ui/react/select'
import { WorkspaceIcon } from '@/components/workspace-icon'

export function SelectControl({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }>; label: string }) {
  return <Select.Root value={value} onValueChange={next => { if (next !== null) onChange(next) }} items={options}>
    <Select.Trigger aria-label={label} className="flex h-9 min-w-48 items-center justify-between gap-3 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Select.Value /><Select.Icon><span aria-hidden="true">⌄</span></Select.Icon></Select.Trigger>
    <Select.Portal><Select.Positioner sideOffset={4} className="z-50"><Select.Popup className="max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"><Select.List>{options.map(option => <Select.Item key={option.value} value={option.value} className="flex cursor-default items-center gap-2 rounded px-3 py-2 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"><Select.ItemIndicator><WorkspaceIcon name="check" /></Select.ItemIndicator><Select.ItemText>{option.label}</Select.ItemText></Select.Item>)}</Select.List></Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root>
}
