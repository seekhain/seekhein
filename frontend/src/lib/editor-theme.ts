import type { BeforeMount } from '@monaco-editor/react'
import { getThemeSettings, resolvedMode, subscribeTheme, themes } from './theme'
let editor: Parameters<BeforeMount>[0] | undefined
export function editorThemeName() { return `seekhein-${getThemeSettings().theme}-${resolvedMode()}` }
function register(element: HTMLElement, name: string, dark: boolean) {
  if (!editor) return
  const css = getComputedStyle(element)
  const color = (token: string) => css.getPropertyValue(`--${token}`).trim()
  editor.editor.defineTheme(name, {
    base: dark ? 'vs-dark' : 'vs', inherit: true,
    rules: ['', 'comment', 'keyword', 'string', 'number', 'delimiter', 'identifier', 'function'].map((token, i) => ({ token, foreground: color(['foreground', 'muted-foreground', 'syntax-keyword', 'syntax-string', 'syntax-number', 'foreground', 'syntax-function', 'syntax-function'][i]).slice(1) })),
    colors: Object.fromEntries(Object.entries({
      'editor.background': 'editor-bg', 'editor.foreground': 'foreground',
      'editorLineNumber.foreground': 'muted-foreground', 'editorLineNumber.activeForeground': 'foreground',
      'editorCursor.foreground': 'primary', 'editor.selectionBackground': 'accent',
      'editor.inactiveSelectionBackground': 'secondary', 'editor.lineHighlightBackground': 'muted',
      'editor.lineHighlightBorder': 'editor-bg', 'editorGutter.background': 'editor-bg',
      'editorIndentGuide.background1': 'border', 'editorIndentGuide.activeBackground1': 'input',
    }).map(([key, token]) => [key, color(token)])),
  })

}
function update() {
  if (!editor) return
  register(document.documentElement, editorThemeName(), resolvedMode() === 'dark')
  editor.editor.setTheme(editorThemeName())
}
subscribeTheme(update)
export const configureEditorThemes: BeforeMount = monaco => { editor = monaco
  const probe = document.createElement('div')
  probe.hidden = true
  document.body.append(probe)
  try {
    for (const theme of Object.keys(themes)) for (const mode of ['light', 'dark']) {
      probe.dataset.theme = theme; probe.classList.toggle('dark', mode === 'dark')
      register(probe, `seekhein-${theme}-${mode}`, mode === 'dark')
    }
  } finally { probe.remove() }
  update() }
