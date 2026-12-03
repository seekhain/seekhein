import { createContext } from 'react'
import type { FeedbackTone } from './feedback'
export type NotificationOptions = { action?: { label: string; onClick: () => void }; persistent?: boolean }
export type NotificationApi = {
  notify: (title: string, description: string, tone?: FeedbackTone, id?: string, options?: NotificationOptions) => string
  dismiss: (id?: string) => void
}
export const NotificationContext = createContext<NotificationApi | null>(null)
