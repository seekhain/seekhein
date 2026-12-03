# Lab sidebar and top bar

No palette values changed. Headers use `--header-height: 48px`. Sidebar becomes an off-canvas drawer below 1024px.

## Files changed for this refinement

- `src/components/app-sidebar.tsx`: stable label spacer, tooltips, active bar, account menu.
- `src/components/workspace-layout.tsx`: breadcrumb, toolbar portal target, shared header height.
- `src/components/lab-breadcrumb.tsx`: actual course/lab names and navigation.
- `src/components/lab-toolbar.tsx`: local-save status, submission allowance, assistant toggle/shortcut.
- `src/components/control-tooltip.tsx`: shared accessible tooltip wrapper.
- `src/components/theme-toggle.tsx`: icon-only toggle.
- `src/components/workspace-icon.tsx`: assistant icon.
- `src/components/ui/sidebar.tsx`, `src/hooks/use-mobile.ts`: 1024px drawer breakpoint and icon sizing.
- `src/pages/lab-page.tsx`: toolbar portal, Instructions label, removal of floating assistant and duplicate save text.
- `src/components/lab-assistant.tsx`, `src/components/execution-output.tsx`, `src/components/loading-state.tsx`, `src/index.css`: shared header height.
- `tests/browser/workflows.spec.ts`: updated assistant selectors and keyboard/responsive coverage.

## Data

Course-bound routes use course API titles and lab summaries. Standalone `/labs/:id` uses the lab title and an All courses destination; its existing response contract does not expose a course identifier, so no course is invented. No deadline field is available. Remaining final submission slots use the existing status response (practice runs do not count). Draft writes are synchronous localStorage writes: Saved locally means this browser/device, not server storage. Storage failures say Not saved; network disconnection alone does not prevent local saving. No Profile or Settings routes exist, so those entries are omitted.

## Keyboard

Tooltips appear on hover and keyboard focus. Account menu uses Base UI navigation: Enter/Space open, arrows navigate, Escape returns focus. Theme choices share the existing store. Assistant uses Alt+Shift+J, because Monaco uses Ctrl+J for macOS Join Lines and Ctrl/Cmd+J as part of a folding chord. Header DOM order is breadcrumbs, local-save status, allowance, assistant, theme; portal rendering preserves that order before pane controls. Existing focus-ring tokens remain in use.
