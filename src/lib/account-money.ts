export function toCents(value: number | string | null): bigint {
  const normalized = String(value ?? "0").trim();
  const match = normalized.match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return BigInt(0);
  const cents = BigInt(match[2]) * BigInt(100) + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -cents : cents;
}

export function formatCents(value: bigint): string {
  const isNegative = value < BigInt(0);
  const absolute = isNegative ? -value : value;
  const whole = absolute / BigInt(100);
  const cents = String(absolute % BigInt(100)).padStart(2, "0");
  return `${isNegative ? "−" : ""}R$ ${new Intl.NumberFormat("pt-BR").format(whole)},${cents}`;
}
