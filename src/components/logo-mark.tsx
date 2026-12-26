export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 76 40" className={className} fill="none" aria-hidden="true">
      <g className="fh-ring-l"><circle cx="24" cy="20" r="15" stroke="currentColor" strokeWidth="3.5" /></g>
      <g className="fh-ring-r"><circle cx="48" cy="20" r="15" stroke="#bfe40f" strokeWidth="3.5" /></g>
    </svg>
  );
}
