export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header>
      <h1 className="font-display text-[40px] leading-none md:text-5xl">{title}</h1>
      {description ? <p className="mt-2.5 max-w-xl text-[13px] leading-5 md:text-sm md:leading-6 text-muted-foreground">{description}</p> : null}
    </header>
  );
}
