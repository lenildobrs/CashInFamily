"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesColumn, Home, Plus, ReceiptText, Tags, Wallet, type LucideIcon } from "lucide-react";

import { SessionActions } from "@/app/session-actions";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon };

const items: NavItem[] = [
  { href: "/", label: "Início", icon: Home },
  { href: "/analytics", label: "Análise", icon: ChartNoAxesColumn },
  { href: "/transactions", label: "Lançamentos", icon: ReceiptText },
  { href: "/accounts", label: "Contas", icon: Wallet },
  { href: "/categories", label: "Categorias", icon: Tags },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
}

function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("text-xl font-extrabold tracking-tight", className)}>
      FinHome<span aria-hidden="true" className="ml-1 inline-block size-1.5 rounded-full bg-lime align-super" />
    </span>
  );
}

export function AppShell({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  const isActive = useIsActive();
  const [home, analytics, , accounts, categories] = items;

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col bg-ink p-4 text-white md:flex">
        <Link className="px-4 pt-3 pb-8 text-white" href="/" aria-label="FinHome, início">
          <Wordmark />
        </Link>
        <nav aria-label="Navegação principal" className="flex flex-col gap-1.5">
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex h-12 items-center gap-3 rounded-2xl px-4 text-[15px] font-bold transition-colors",
                isActive(href) ? "bg-lime text-ink" : "text-white/85 hover:bg-white/10",
              )}
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto">
          {footer}
          <SessionActions placement="up" tone="dark" />
        </div>
      </aside>

      <main className="md:pl-[248px]">
        <div className="mx-auto w-full max-w-[1200px] px-5 pt-[max(1.75rem,env(safe-area-inset-top))] pb-32 md:px-10 md:pt-8 md:pb-12">
          {children}
        </div>
      </main>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 flex h-16 items-center justify-around rounded-full bg-ink px-2 shadow-[0_10px_30px_rgba(12,42,10,0.35)] md:hidden"
      >
        {[home, analytics].map(({ href, label, icon: Icon }) => (
          <MobileItem key={href} href={href} label={label} active={isActive(href)}><Icon size={22} aria-hidden="true" /></MobileItem>
        ))}
        <Link
          href="/transactions#novo"
          aria-label="Adicionar lançamento"
          className="flex size-12 items-center justify-center rounded-full border-2 border-white/85 text-white"
        >
          <Plus size={22} strokeWidth={2.4} aria-hidden="true" />
        </Link>
        {[accounts, categories].map(({ href, label, icon: Icon }) => (
          <MobileItem key={href} href={href} label={label} active={isActive(href)}><Icon size={22} aria-hidden="true" /></MobileItem>
        ))}
      </nav>
    </div>
  );
}

function MobileItem({ href, label, active, children }: { href: string; label: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn("flex size-12 items-center justify-center rounded-full transition-colors", active ? "bg-lime text-ink" : "text-white")}
    >
      {children}
    </Link>
  );
}
