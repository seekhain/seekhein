# Toast refinement

Files: components/notification-provider.tsx, hooks/use-notifications.ts, lib/notifications-context.ts, index.css, components/dev/ToastPreview.tsx, lib/telemetry.ts, tests/browser/toast-preview.spec.ts, tests/browser/workflows.spec.ts.

Position is configured in TOAST_POSITION in notification-provider.tsx: below the shared header height plus 12px, actual sidebar right edge plus 12px; below 1024px, 12px margins. The sidebar is measured during visible notifications, including transitions. Stack gap is 8px, width at most 380px on desktop, limit remains 2. Tall messages scroll inside bounded toasts to keep the lower composer area clear.

Base UI still handles Close, Escape, swipe dismissal (now left), visibility limits, focus, and the optional action. Its public API has no remaining-time/progress interface. Library auto-dismiss is disabled, and one clock drives the progress bar and expiration together, pausing on hover, focus, hidden tabs/window blur, or when limited. Existing dismiss helper and labeled close control remain available. Repeated identical type/title/body messages upsert one toast, reset its duration, and increment ×N. Toasts slide in from the left. Reduced motion suppresses slide-in; progress remains a truthful time indicator.

Warning policy: Activity sync needs attention is persistent (storage/read/access/delivery issues). Existing caller still clears it on recovery or navigation. Editor action blocked remains informational and timed for 8 seconds. All errors are persistent. Success/info remain 6 seconds. Callers can explicitly override warning persistence via optional options.

API: notify(title, description, tone, optionalId, { action: { label, onClick }, persistent }). Existing calls remain compatible. No actions were attached to production triggers.

Copy changes (one production string):
- Before: Activity delivery pending. It will retry automatically; keep this page open when possible.
- After: Sync is pending. It will retry automatically. Keep this page open.
- The matching preview example uses the same replacement. Other production toast text is unchanged.

Icons use inline Lucide CircleCheck, TriangleAlert, CircleX and Info geometry, avoiding a new dependency. Toast colors reference existing success/warning/destructive/info tokens. Inline Notice components are unchanged. Each toast has a 3px type accent, identical neutral border/shadow, and a tinted 32px icon tile with a 20px icon. No palette values changed.

Preview-only additions: all types, action callback, long message, duplicate counter, persistent error. Usage labels now use foreground. Preview documentation describes persistence and paused timers. Route remains /toast-preview and development-only.
