import type { ReactNode } from "react";

export function AuthShell({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f5f8f7] px-4 py-6 text-[#103835] [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#006554] [&_button]:touch-manipulation">
      <section className="w-full min-w-0 max-w-md overflow-hidden rounded-3xl border border-[#d8e4e1] bg-white">
        <header className="relative isolate overflow-hidden bg-[#063e3b] p-6 text-white sm:p-8">
          <svg aria-hidden="true" className="absolute -right-16 -top-12 -z-10 h-48 w-52 opacity-35" viewBox="0 0 300 220" fill="none" stroke="#72e2ba">
            {Array.from({ length: 28 }, (_, index) => (
              <ellipse key={index} cx="176" cy="91" rx="144" ry={38 + index} transform={`rotate(${index * 4 - 70} 176 91)`} />
            ))}
          </svg>
          <div className="flex items-center gap-2 font-semibold tracking-tight" translate="no">
            <svg aria-hidden="true" width="36" height="30" viewBox="0 0 40 32" fill="none" strokeWidth="4">
              <circle cx="14" cy="16" r="11" stroke="white" />
              <circle cx="26" cy="16" r="11" stroke="#8bf0ca" />
            </svg>
            Finanças a Dois
          </div>
          <h1 className="mt-7 text-balance text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-pretty text-sm leading-5 text-[#d2eee6]">{description}</p>
        </header>
        <div className="p-5 sm:p-8">{children}</div>
      </section>
    </main>
  );
}
