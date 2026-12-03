import type { ReactElement, ReactNode } from 'react'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
export function ControlTooltip({ children, label, side = 'bottom' }: { children: ReactElement; label: ReactNode; side?: 'right' | 'bottom' }) {
  return <Tooltip><TooltipTrigger render={children} /><TooltipContent role="tooltip" side={side}>{label}</TooltipContent></Tooltip>
}
