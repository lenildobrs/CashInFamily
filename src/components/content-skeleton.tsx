export function ContentSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Carregando" className="space-y-4">
      <div className="h-9 w-56 rounded-full bg-surface motion-safe:animate-pulse" />
      <div className="h-44 rounded-[2rem] bg-surface motion-safe:animate-pulse" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-3xl bg-surface motion-safe:animate-pulse" />
        <div className="h-24 rounded-3xl bg-surface motion-safe:animate-pulse" />
      </div>
      <div className="h-16 rounded-[1.25rem] bg-surface motion-safe:animate-pulse" />
      <div className="h-16 rounded-[1.25rem] bg-surface motion-safe:animate-pulse" />
      <span className="sr-only">Carregando…</span>
    </div>
  );
}
