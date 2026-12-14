"use client";

import { useActionState, useState } from "react";
import Image from "next/image";

import { enrollTotpAction, verifyTotpAction, type Enrollment, type MfaState } from "./actions";

const initialState: MfaState = {};

export function MfaForm({ verifiedFactorId, nextPath }: { verifiedFactorId: string | null; nextPath: "/" | "/household/accept" }) {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [enrollError, setEnrollError] = useState("");
  const [pending, setPending] = useState(false);
  const [state, action, verifying] = useActionState(verifyTotpAction, initialState);

  async function startEnrollment() {
    setPending(true);
    setEnrollError("");
    const result = await enrollTotpAction();
    if ("error" in result) setEnrollError(result.error);
    else setEnrollment(result);
    setPending(false);
  }

  const factorId = verifiedFactorId ?? enrollment?.id;

  return (
    <div className="mt-7 space-y-5">
      {!factorId ? (
        <>
          <p className="text-sm leading-6 text-muted-foreground">Configure um aplicativo autenticador, como Google Authenticator, Microsoft Authenticator ou 1Password, para proteger sua conta.</p>
          {enrollError ? <p aria-live="polite" className="text-sm text-destructive">{enrollError}</p> : null}
          <button className="h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60" disabled={pending} onClick={startEnrollment} type="button">
            {pending ? "Preparando…" : "Configurar autenticador"}
          </button>
        </>
      ) : null}

      {enrollment && !verifiedFactorId ? (
        <div className="rounded-2xl border border-border bg-white p-4 text-center">
          <p className="text-sm font-medium">Leia este QR code no aplicativo</p>
          {/* The QR code is supplied by Supabase Auth as SVG. */}
          <Image alt="QR code para configurar o autenticador" className="mx-auto mt-4 size-48" height={192} unoptimized src={getQrImageSource(enrollment.qrCode)} width={192} />
          <p className="mt-3 text-xs text-muted-foreground">Se preferir, digite esta chave manualmente:</p>
          <code className="mt-1 block break-all rounded-lg bg-muted p-2 text-xs">{enrollment.secret}</code>
        </div>
      ) : null}

      {factorId ? (
        <form action={action} className="space-y-4">
          <input name="factorId" type="hidden" value={factorId} />
          <input name="next" type="hidden" value={nextPath} />
          <label className="block space-y-2 text-sm font-medium">
            Código de seis dígitos
            <input autoComplete="one-time-code" className="h-12 w-full rounded-xl border border-border bg-white px-3 text-center text-lg tracking-[0.35em] outline-none focus-visible:ring-2 focus-visible:ring-ring" inputMode="numeric" maxLength={6} minLength={6} name="code" pattern="[0-9]{6}" required />
          </label>
          {state.error ? <p aria-live="polite" className="text-sm text-destructive">{state.error}</p> : null}
          <button className="h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60" disabled={verifying} type="submit">
            {verifying ? "Verificando…" : "Confirmar código"}
          </button>
        </form>
      ) : null}
    </div>
  );
}


function getQrImageSource(qrCode: string): string {
  const dataUrlMatch = qrCode.match(/^(data:image\/[^,]+,)([\s\S]*)$/);
  if (!dataUrlMatch) return `data:image/svg+xml;utf-8,${encodeURIComponent(qrCode)}`;

  const [wholeUrl, prefix, payload] = dataUrlMatch;
  if (prefix.includes(';base64,') || !payload.includes('<')) return wholeUrl;
  return `${prefix}${encodeURIComponent(payload)}`;
}
