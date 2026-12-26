"use client";

import { useState } from "react";
import { Pie, PieChart } from "recharts";

export type Slice = {
  label: string;
  amount: string;
  share: number;
};

const palette = ["#0c2a0a", "#3f9fd9", "#86cf5f", "#e8b923", "#566348", "#bfe40f"];

export function SpendingChart({ categories, people }: { categories: Slice[] | null; people: Slice[] }) {
  const [byPerson, setByPerson] = useState(false);
  const rows = byPerson ? people : categories;
  const data = rows?.map((row, index) => ({ ...row, fill: palette[index % palette.length] }));

  return (
    <section className="min-w-0 rounded-[2rem] bg-surface p-6">
      <h2 className="font-display text-3xl leading-none">Despesas do mês</h2>
      <div role="group" aria-label="Agrupar despesas" className="mt-4 flex rounded-full bg-white p-1">
        {["Categoria", "Responsável"].map((label, index) => (
          <button key={label} type="button" aria-pressed={byPerson === (index === 1)}
            onClick={() => setByPerson(index === 1)}
            className="min-h-11 flex-1 cursor-pointer rounded-full text-sm font-bold hover:bg-surface aria-pressed:bg-ink aria-pressed:text-white">
            {label}
          </button>
        ))}
      </div>
      {!data ? (
        <p className="mt-4 text-sm">Não foi possível carregar as categorias. Atualize a página para tentar novamente.</p>
      ) : (
        <>
          <div aria-hidden="true" className="relative mx-auto my-4 size-44">
            <PieChart width={176} height={176} accessibilityLayer={false}>
              <Pie data={data} dataKey="share" nameKey="label" innerRadius={62} outerRadius={84}
                startAngle={90} endAngle={-270} stroke="#f0f2e8" strokeWidth={2} isAnimationActive={false} />
            </PieChart>
            <div className="absolute inset-0 grid place-content-center text-center">
              <strong className="text-2xl tracking-tight">{data[0].share.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</strong>
              <span className="max-w-24 truncate text-xs text-muted-foreground">{data[0].label}</span>
            </div>
          </div>
          <ul aria-label={byPerson ? "Gastos por responsável" : "Gastos por categoria"} className="divide-y divide-ink/10">
            {data.map(({ label, amount, share, fill }, index) => (
              <li key={index} className="flex flex-wrap items-center gap-2 py-3 text-sm">
                <svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="6" fill={fill} /></svg>
                <span className="min-w-20 flex-1">{label}</span>
                <span className="text-muted-foreground">{share > 0 && share < 0.1 ? "<0,1" : share.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</span>
                <strong className="min-w-24 text-right">{amount}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
