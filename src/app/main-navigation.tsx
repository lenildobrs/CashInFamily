import { House, Plus, ReceiptText, Tags, Wallet } from "lucide-react";
import Link from "next/link";

export function MainNavigation({ current }: { current?: "/" | "/accounts" | "/categories" }) {
  const navigation = [
    { href: "/", label: "Painel", icon: House },
    { href: "/transactions#historico", label: "Histórico", icon: ReceiptText },
    { href: "/transactions#novo", label: "Adicionar", icon: Plus },
    { href: "/accounts", label: "Contas", icon: Wallet },
    { href: "/categories", label: "Categorias", icon: Tags },
  ];

  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 items-center border-t border-[#d8e4e1] bg-white pb-[calc(.5rem+env(safe-area-inset-bottom))] pt-2 md:static md:mx-auto md:max-w-5xl md:border-0 md:bg-transparent md:px-8 md:pb-6">
      {navigation.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={href === current ? "page" : undefined}
          className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-center text-[.6875rem] font-medium text-[#476460] hover:bg-[#e2efeb] aria-[current=page]:font-bold aria-[current=page]:text-[#006554] md:flex-row md:gap-2 md:text-sm">
          <Icon aria-hidden="true" className={Icon === Plus ? "size-11 rounded-full bg-[#006554] p-2.5 text-white" : "size-5"} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
