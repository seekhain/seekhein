// TEMPORARY: development-only color comparison, remove after choosing a theme.
import { themes } from '@/lib/theme'
export function ThemeGallery() {
  return <main className="p-6"><h1 className="mb-4 text-xl">Theme gallery</h1><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
    {Object.entries(themes).flatMap(([id, name]) => ['light', 'dark'].map(mode => <section key={`${id}-${mode}`} data-theme={id} className={`${mode === 'dark' ? 'dark' : ''} rounded-xl border bg-background p-4 text-foreground`}>
      <h2 className="mb-3 font-medium">{name} · {mode}</h2>
      <div className="grid grid-cols-2 gap-1 text-xs">
        <article className="rounded border bg-card p-3"><h3 className="font-medium">Python lab</h3><p className="mt-2 text-muted-foreground">Write a function that adds two numbers.</p><a href="#gallery-actions" className="text-info underline">Read instructions</a></article>
        <pre className="overflow-auto rounded border bg-editor-bg p-3"><code><span style={{ color: 'var(--syntax-keyword)' }}>def</span> add(a, b):{'\n'}    return a + b</code></pre>
        <div className="rounded border bg-console-bg p-3 text-console-fg"><p>Console</p><p className="text-success">✓ Tests passed</p><p className="text-destructive">Error: invalid input</p></div>
        <aside className="rounded border bg-card p-3"><h3 className="text-ai">Lab assistant</h3><p className="mt-2 text-muted-foreground">What happens with an empty list?</p></aside>
      </div>
      <div className="mt-3 flex gap-2"><button className="rounded bg-primary px-3 py-2 text-primary-foreground">Run code</button><button className="rounded bg-secondary px-3 py-2 text-secondary-foreground">Details</button></div>
      <input aria-label={`${name} ${mode} sample input`} placeholder="Ask about your code…" className="mt-3 w-full rounded border bg-card px-3 py-2 text-sm" />
    </section>))}
  </div></main>
}
