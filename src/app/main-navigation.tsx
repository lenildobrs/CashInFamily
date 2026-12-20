import { ChartNoAxesColumn, House, Plus, Tags, Wallet } from "lucide-react";
import Link from "next/link";

export function MainNavigation({ current }: { current?: "/" | "/accounts" | "/categories" | "/analytics" }) {
  const navigation = [
    { href: "/", label: "Início", icon: House },
    { href: "/analytics", label: "Análise", icon: ChartNoAxesColumn },
    { href: "/accounts", label: "Contas", icon: Wallet },
    { href: "/categories", label: "Categorias", icon: Tags },
  ];

  return (
    <>
      <nav aria-label="Navegação principal" className="fixed bottom-[max(1.1rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-[#30443d]/90 p-1.5 text-white shadow-[0_12px_35px_rgba(0,0,0,.28)] backdrop-blur-xl">
        {navigation.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={href === current ? "page" : undefined} aria-label={label}
            className="grid size-12 place-items-center rounded-full text-white/75 transition hover:bg-white/10 aria-[current=page]:bg-[#c9ef61] aria-[current=page]:text-[#10251c]">
            <Icon aria-hidden="true" size={21} strokeWidth={1.8} />
          </Link>
        ))}
      </nav>
      <Link href="/transactions#novo" aria-label="Adicionar lançamento"
        className="fixed bottom-[max(5.3rem,calc(env(safe-area-inset-bottom)+4.2rem))] left-[calc(50%+8.8rem)] z-30 grid size-14 -translate-x-1/2 place-items-center rounded-full bg-[#c9ef61] text-[#10251c] shadow-[0_8px_24px_rgba(0,0,0,.28)] transition hover:bg-[#d9fa7a]">
        <Plus aria-hidden="true" size={25} />
      </Link>
    </>
  );
}
