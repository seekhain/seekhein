# Temporary theme preview

Branch: `test/multi-theme-preview`. Layouts are unchanged. Tailwind v4 uses raw hex CSS variables in `src/index.css`.

The existing external theme store (`src/lib/theme.ts`) is extended instead of adding a second provider. It stores `{theme, mode}` at `seekhein:theme`, migrates old light/dark strings, follows system changes in System mode, synchronizes tabs, and works in memory if storage is unavailable. `public/theme-init.js` runs synchronously in the HTML head before application/CSS startup. Default: Teal Spark + System.

Monaco registers each palette/mode lazily from computed CSS tokens on mounting or switching; all eight combinations are supported. Switching calls `setTheme` without recreating the editor or losing code. Python identifiers use the function tint; Monaco's default tokenizer does not reliably distinguish every Python function name from other identifiers.

## Contrast

WCAG relative sRGB luminance ratios. Body compares foreground/background; muted compares muted-foreground/muted (also readable on card/background); buttons compare primary-foreground/primary. All exceed 4.5:1. Indigo primary adjusted from #6366F1 to #7376F5 to permit AA with dark button text. Semantic success/warning/destructive retain the requested brand values and remain accompanied by status wording; this table does not claim every semantic color is AA small text.

| Theme | Mode | Body | Muted | Primary button |
| --- | --- | --- | --- | --- |
| teal | light | 15.31:1 | 6.05:1 | 7.77:1 |
| teal | dark | 15.51:1 | 7.00:1 | 7.77:1 |
| indigo | light | 15.13:1 | 6.05:1 | 5.19:1 |
| indigo | dark | 15.33:1 | 7.00:1 | 5.19:1 |
| emerald | light | 15.36:1 | 6.05:1 | 7.62:1 |
| emerald | dark | 15.71:1 | 7.00:1 | 7.62:1 |
| coral | light | 15.45:1 | 6.05:1 | 6.90:1 |
| coral | dark | 15.57:1 | 7.00:1 | 6.90:1 |

## Hardcoded replacements

- `brand-icon.tsx` and `loader-preview.tsx`: #a5bbd8 fill → info token.
- `submission-controls.tsx`: amber-300 indicator → warning.
- `ui/sheet.tsx`: black/80 overlay → overlay/80.
- `editor-theme.ts`: all hardcoded editor background, foreground, cursor, gutter, line-number, selection, highlight, indent guide, and syntax colors → CSS tokens; transparent-black highlight border → editor-bg.
- Global theme blocks: original fixed palette replaced with four complete light/dark sets; radius retained.
- Editor panel surface → editor-bg; execution output → console-bg/console-fg.
- Assistant header accent and send button → ai/ai-foreground. Existing message layout is retained (there was no avatar to recolor).

## Finalizing

1. Remove the ThemePreviewSwitcher import and single render from App.tsx; delete components/dev/ThemePreviewSwitcher.tsx.
2. Keep the chosen light/dark CSS blocks. Give those blocks the :root / :root.dark fallback selectors currently on teal.
3. Restrict the themes map and Palette type in lib/theme.ts to the chosen palette; change its default and the allowed/default palette in public/theme-init.js. Old stored selections then fall back to the chosen palette.
4. Keep the normal ThemeToggle, system-mode support, initialization script, and Monaco integration.
5. The static favicon is a separate SVG document and cannot inherit page CSS variables; its original palette remains unchanged.


# Expanded preview (10 palettes)

The switcher and `/theme-gallery` route are now gated by `import.meta.env.DEV`. Alt+T cycles all themes; Alt+M toggles the resolved light/dark mode. The grouped menu includes background/primary/secondary swatches. All 20 Monaco themes register from computed styles at editor initialization and the active theme refreshes on every change.

Re-run `node scripts/check-theme-contrast.mjs` from frontend to validate the actual CSS. The optional `--fix` mode adjusts failing foregrounds toward dark ink or off-white; it does not change primary fills. Secondary surfaces remain muted; colorful highlights use info/chart tokens.

| Theme | Mode | Body/background | Muted/card | Button | Info/background |
|---|---|---|---|---|---|
| teal | light | 15.31:1 | 7.00:1 | 7.77:1 | 4.60:1 |
| teal | dark | 15.51:1 | 8.61:1 | 7.77:1 | 8.72:1 |
| indigo | light | 15.13:1 | 7.00:1 | 5.19:1 | 4.55:1 |
| indigo | dark | 15.33:1 | 8.61:1 | 5.19:1 | 10.24:1 |
| emerald | light | 15.36:1 | 7.00:1 | 7.62:1 | 4.55:1 |
| emerald | dark | 15.71:1 | 8.61:1 | 7.62:1 | 4.56:1 |
| coral | light | 15.45:1 | 7.00:1 | 6.90:1 | 4.61:1 |
| coral | dark | 15.57:1 | 8.61:1 | 6.90:1 | 6.78:1 |
| gold | light | 15.53:1 | 6.54:1 | 11.25:1 | 9.73:1 |
| gold | dark | 14.61:1 | 6.58:1 | 11.25:1 | 11.25:1 |
| ember | light | 17.31:1 | 6.20:1 | 4.97:1 | 5.71:1 |
| ember | dark | 14.81:1 | 5.15:1 | 5.66:1 | 4.53:1 |
| lime | light | 16.65:1 | 6.02:1 | 4.79:1 | 5.92:1 |
| lime | dark | 14.72:1 | 5.98:1 | 12.32:1 | 7.39:1 |
| violet | light | 15.75:1 | 6.18:1 | 7.56:1 | 5.13:1 |
| violet | dark | 15.14:1 | 6.47:1 | 4.85:1 | 10.00:1 |
| paper | light | 14.01:1 | 5.88:1 | 5.25:1 | 5.92:1 |
| paper | dark | 14.53:1 | 6.20:1 | 9.59:1 | 10.69:1 |
| ocean | light | 16.67:1 | 5.90:1 | 5.69:1 | 5.16:1 |
| ocean | dark | 14.97:1 | 6.54:1 | 8.26:1 | 11.95:1 |

## AA adjustments
| Theme | Mode | Token | Before | After |
|---|---|---|---|---|
| teal | light | info | #F59E0B | #9c670b |
| indigo | light | info | #22D3EE | #197d8d |
| emerald | light | info | #8B5CF6 | #8256e6 |
| emerald | dark | info | #8B5CF6 | #8c5ef6 |
| coral | light | info | #0EA5E9 | #0d7aab |
| ember | dark | info | #0079F2 | #087df2 |


Cleanup: delete both files in components/dev, remove their imports and DEV-guarded renders/routes in App.tsx, and remove the preview browser test. Retain your chosen CSS light/dark blocks with root fallback selectors; restrict the themes map and startup allowlist/default in public/theme-init.js to that palette. Keep the theme store, normal toggle, and Monaco integration. Update the contrast test if token requirements change.
