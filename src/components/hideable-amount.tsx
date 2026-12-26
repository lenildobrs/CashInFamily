"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function HideableAmount({ label, value, chip }: { label: string; value: string; chip: string }) {
  const [hidden, setHidden] = useState(false);
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] font-semibold md:text-sm">
          {label}
          <button type="button" aria-pressed={hidden} aria-label={hidden ? "Mostrar saldo" : "Esconder saldo"} className="-m-2 flex cursor-pointer p-2" onClick={() => setHidden((current) => !current)}>
            {hidden ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        <span className="rounded-full border-[1.5px] border-ink px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em]">{chip}</span>
      </div>
      <p data-financial-value className="mt-auto pt-4 text-[40px] leading-none font-extrabold tracking-tight md:text-6xl">{hidden ? "R$ ••••••" : value}</p>
    </>
  );
}
