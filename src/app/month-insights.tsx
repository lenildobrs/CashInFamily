import { formatCents, toCents } from "@/lib/account-money";
import { SpendingChart } from "./spending-chart";

type Entry = {
  kind: string;
  transaction_date: string;
  amount: string | number;
};

type ExpenseEntry = Entry & { category_id: string; responsible_member_id: string | null };

export function totals(entries: Entry[]) {
  let income = BigInt(0);
  let expenses = BigInt(0);
  for (const entry of entries) {
    if (entry.kind === "income") income += toCents(entry.amount);
    else expenses += toCents(entry.amount);
  }
  return { income, expenses, net: income - expenses };
}

function breakdown(entries: ExpenseEntry[], field: "category_id" | "responsible_member_id", labels: Map<string, string>) {
  const sums = new Map<string | null, bigint>();
  let total = BigInt(0);
  for (const entry of entries) {
    const key = entry[field];
    const cents = toCents(entry.amount);
    sums.set(key, (sums.get(key) ?? BigInt(0)) + cents);
    total += cents;
  }
  return Array.from(sums)
    .sort(([, a], [, b]) => a === b ? 0 : a > b ? -1 : 1)
    .map(([key, amount]) => ({
      label: key === null ? "Casal" : labels.get(key) ?? "Sem identificação",
      amount: formatCents(amount),
      share: Number(amount) / Number(total) * 100,
    }));
}

type Props = {
  entries: ExpenseEntry[];
  previous: Entry[] | null;
  categories: { id: string; name: string }[] | null;
  members: { id: string; display_name: string }[];
  currentStart: string;
  previousStart: string;
  days: number;
};

export function MonthInsights({ entries, previous, categories, members, currentStart, previousStart, days }: Props) {
  const expenses = entries.filter((entry) => entry.kind === "expense");
  const current = entries.filter((entry) => Number(entry.transaction_date.slice(8)) <= days);
  const month = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });
  const nowLabel = month.format(new Date(currentStart));
  const beforeLabel = month.format(new Date(previousStart));
  const now = totals(current);
  const before = totals(previous ?? []);
  const metrics = [
    { label: "Receitas", value: now.income, prior: before.income },
    { label: "Despesas", value: now.expenses, prior: before.expenses },
    { label: "Resultado", value: now.net, prior: before.net },
  ];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {expenses.length ? (
        <SpendingChart
          categories={categories && breakdown(expenses, "category_id", new Map(categories.map((item) => [item.id, item.name])))}
          people={breakdown(expenses, "responsible_member_id", new Map(members.map((item) => [item.id, item.display_name])))}
        />
      ) : <p className="text-sm text-muted-foreground">Ainda não há despesas registradas neste mês.</p>}
      <section className="min-w-0 rounded-[2rem] bg-surface p-6">
        <h2 className="font-display text-3xl leading-none">Comparação mensal</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {days === 1 ? "Dia 1" : `Dias 1 a ${days}`} de {nowLabel} e {beforeLabel}
        </p>
        {!previous ? (
          <p className="mt-4 text-sm">Não foi possível carregar o mês anterior. Atualize a página para tentar novamente.</p>
        ) : !previous.length || !current.length ? (
          <p className="mt-4 text-sm">Sem lançamentos nesse período de {!previous.length ? beforeLabel : nowLabel}. A comparação precisa de registros nos dois meses.</p>
        ) : (
          <dl className="mt-3 divide-y divide-ink/10">
            {metrics.map(({ label, value, prior }) => {
              const difference = value - prior;
              return (
                <div key={label} className="py-4">
                  <dt className="font-semibold">{label}</dt>
                  <dd className="mt-2 flex flex-wrap justify-between gap-2 text-sm">
                    <span className="first-letter:uppercase">{beforeLabel} · {formatCents(prior)}</span>
                    <span className="first-letter:uppercase">{nowLabel} · {formatCents(value)}</span>
                  </dd>
                  <dd className="mt-2 text-sm font-extrabold">
                    {difference === BigInt(0) ? "Sem alteração" : difference > 0
                      ? `${formatCents(difference)} a mais` : `${formatCents(-difference)} a menos`}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </section>
    </div>
  );
}
