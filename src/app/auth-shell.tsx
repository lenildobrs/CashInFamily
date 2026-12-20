import type { ReactNode } from "react";

export function AuthShell({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-[#faf9f5] text-[#10251c] [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#b9df61] [&_button]:touch-manipulation">
      <section className="relative mx-auto flex min-h-dvh w-full max-w-[390px] flex-col overflow-hidden bg-[#10251c] shadow-2xl">
        <header className="relative flex min-h-[47dvh] flex-col overflow-hidden bg-[radial-gradient(ellipse_at_72%_38%,#31582c_0%,#123e32_43%,#10251c_78%)] px-7 pb-16 pt-10 text-white">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-80">
            <svg className="absolute -bottom-4 left-[-12%] h-[65%] w-[125%]" viewBox="0 0 430 360" fill="none" preserveAspectRatio="none">
              <path d="M-20 320C70 294 70 260 137 270s73-78 137-54 68-80 186-150" stroke="#c9ef61" strokeWidth="4" />
              <circle cx="278" cy="216" r="8" fill="#f8f9ef" stroke="#c9ef61" strokeWidth="4" />
              <path d="M-10 340C80 318 84 286 144 295s77-68 141-48 76-76 183-140" stroke="#80b899" strokeOpacity=".45" strokeWidth="2" />
            </svg>
          </div>
          <div className="relative z-10 flex items-center gap-2.5" data-brand translate="no">
            <svg aria-hidden="true" width="42" height="34" viewBox="0 0 44 36" fill="none">
              <circle cx="16" cy="18" r="13" stroke="white" strokeWidth="2.5" />
              <circle cx="28" cy="18" r="13" stroke="#c9ef61" strokeWidth="2.5" />
            </svg>
            <span className="text-lg font-bold tracking-tight">Finanças a Dois</span>
          </div>
          <p className="relative z-10 mt-auto max-w-[16rem] text-sm leading-6 text-[#d2e4d8]">Acompanhe as finanças da família em um só lugar.</p>
        </header>
        <div className="relative -mt-7 flex-1 rounded-t-[2rem] bg-[#eef1e9] px-5 pb-8 pt-6">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm leading-5 text-[#617067]">{description}</p>
          <div className="mt-6 rounded-[1.65rem] bg-white p-5 shadow-[0_8px_28px_rgba(18,37,29,.08)]">{children}</div>
        </div>
      </section>
    </main>
  );
}
