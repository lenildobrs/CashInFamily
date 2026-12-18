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
    try {
      const result = await enrollTotpAction();
      if ("error" in result) setEnrollError(result.error);
      else setEnrollment(result);
    } finally {
      setPending(false);
    }
  }

  const factorId = verifiedFactorId ?? enrollment?.id;

  return (
    <div className="space-y-5">
      {!factorId ? (
        <>
          <p className="text-sm leading-6 text-[#476460]">Tenha em mãos um app como Google Authenticator ou Microsoft Authenticator. Na próxima etapa, você poderá usar o QR code ou a chave manual.</p>
          {enrollError ? <p role="alert" className="rounded-xl bg-[#ffebe4] p-3 text-sm text-[#8e321c]">{enrollError}</p> : null}
          <button className="min-h-12 w-full cursor-pointer rounded-xl bg-[#006554] px-4 text-base font-semibold text-white hover:bg-[#064e46] disabled:cursor-wait disabled:opacity-60" disabled={pending} onClick={startEnrollment} type="button">
            {pending ? "Preparando…" : "Configurar autenticador"}
          </button>
        </>
      ) : null}

      {enrollment && !verifiedFactorId ? (
        <div className="text-center">
          <p className="text-sm font-medium">Escaneie o QR code com o autenticador.</p>
          {/* The QR code is supplied by Supabase Auth as SVG. */}
          <Image alt="QR code para configurar o autenticador" className="mx-auto my-2 h-auto w-48 max-w-full" height={192} unoptimized src={getQrImageSource(enrollment.qrCode)} width={192} />
          <details className="rounded-xl bg-[#edf5f2] px-3 text-left text-sm">
            <summary className="cursor-pointer py-3.5 font-semibold text-[#006554] hover:underline">
              Usar chave manual neste celular
            </summary>
            <p className="text-[#476460]">No autenticador, escolha inserir uma chave de configuração. Use a opção baseada em tempo.</p>
            <code className="block select-all break-all py-3 text-base" translate="no">{enrollment.secret}</code>
          </details>
        </div>
      ) : null}

      {factorId ? (
        <form action={action} className="space-y-4">
          <input name="factorId" type="hidden" value={factorId} />
          <input name="next" type="hidden" value={nextPath} />
          <label className="block space-y-2 text-sm font-medium">
            Código de seis dígitos
            <input autoComplete="one-time-code" className="mt-2 h-14 w-full rounded-xl border border-[#819d98] bg-white px-2 text-center text-2xl font-semibold tracking-[0.25em] tabular-nums" inputMode="numeric" maxLength={6} minLength={6} name="code" pattern="[0-9]{6}" required />
          </label>
          {state.error ? <p role="alert" className="rounded-xl bg-[#ffebe4] p-3 text-sm text-[#8e321c]">{state.error}</p> : null}
          <button className="min-h-12 w-full cursor-pointer rounded-xl bg-[#006554] px-4 text-base font-semibold text-white hover:bg-[#064e46] disabled:cursor-wait disabled:opacity-60" disabled={verifying} type="submit">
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
