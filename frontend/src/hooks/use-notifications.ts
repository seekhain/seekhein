import { useContext } from 'react'
import { NotificationContext } from '@/lib/notifications-context'
export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) throw new Error('Notifications require NotificationProvider')
  return context
}
