import { useSyncExternalStore } from 'react'
export const themes = { teal: 'Teal Spark', indigo: 'Indigo Pulse', emerald: 'Emerald Terminal', coral: 'Coral Campus', gold: 'Midnight Gold', ember: 'Navy Ember', lime: 'Navy Lime', violet: 'Violet Pulse', paper: 'Paper & Ink', ocean: 'Ocean Mint' } as const
export type Palette = keyof typeof themes
export type Mode = 'light' | 'dark' | 'system'
const key = 'seekhein:theme'
const system = window.matchMedia('(prefers-color-scheme: dark)')
let settings = { theme: (document.documentElement.dataset.theme || 'paper') as Palette, mode: (document.documentElement.dataset.mode || 'system') as Mode }
const listeners = new Set<() => void>()
export function resolvedMode() { return settings.mode === 'system' ? system.matches ? 'dark' : 'light' : settings.mode }
export function getThemeSettings() { return settings }
export function subscribeTheme(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } }
function apply() {
  const root = document.documentElement
  root.dataset.theme = settings.theme; root.dataset.mode = settings.mode
  root.classList.toggle('dark', resolvedMode() === 'dark'); root.style.colorScheme = resolvedMode()
  listeners.forEach(listener => listener())
}
export function setThemeSettings(patch: Partial<typeof settings>) {
  settings = { ...settings, ...patch }
  try { localStorage.setItem(key, JSON.stringify(settings)) } catch { /* In-memory preview remains usable. */ }
  apply()
}
system.addEventListener('change', apply)
window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return
  try {
    const raw = localStorage.getItem(key)
    const saved = raw === 'light' || raw === 'dark' ? { mode: raw } : JSON.parse(raw || '{}')
    settings = { theme: Object.hasOwn(themes, saved?.theme) ? saved.theme : 'paper', mode: ['light', 'dark', 'system'].includes(saved?.mode) ? saved.mode : 'system' }
    apply()
  } catch { /* Ignore malformed external writes. */ }
})
export function toggleTheme() { setThemeSettings({ mode: resolvedMode() === 'dark' ? 'light' : 'dark' }) }
export function useTheme() { return useSyncExternalStore(subscribeTheme, resolvedMode) }
export function useThemeSettings() { return useSyncExternalStore(subscribeTheme, getThemeSettings) }
