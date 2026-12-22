export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header>
      <h1 className="font-display text-4xl leading-none md:text-5xl">{title}</h1>
      {description ? <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
    </header>
  );
}
