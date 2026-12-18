"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";

type InstallEvent = Event & {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallApp() {
  const [offer, setOffer] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function capture(event: Event) {
      if (!("prompt" in event)) return;
      event.preventDefault();
      setOffer(event as InstallEvent);
    }
    function finish() {
      setInstalled(true);
      setOffer(null);
    }
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", finish);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", finish);
    };
  }, []);

  async function install() {
    if (!offer) return;
    setOffer(null);
    try {
      const result = await offer.prompt();
      if (result?.outcome === "accepted") setInstalled(true);
    } catch {
      setFailed(true);
    }
  }

  if (installed) return null;
  const label = <><Download size={17} aria-hidden="true" /> Instalar aplicativo</>;
  const control = "flex min-h-12 w-full cursor-pointer list-none items-center justify-center gap-2 text-sm font-semibold text-[#006554] hover:underline";

  return (
    <div className="mx-auto mt-4 max-w-md border-t border-[#d8e4e1] pt-1 [@media(display-mode:standalone)]:hidden">
      {offer ? (
        <button type="button" className={control} onClick={install}>{label}</button>
      ) : (
        <details open={failed || undefined}>
          <summary className={control}>{label}</summary>
          <div className="space-y-3 rounded-xl bg-[#edf5f2] p-4 text-sm leading-5 text-[#103835]">
            {failed && <p role="status">Tente pelo menu do navegador.</p>}
            <p><strong>Android</strong> · No Chrome, abra o menu de três pontos e procure “Instalar app” ou “Adicionar à tela inicial”.</p>
            <p><strong>iPhone</strong> · No Safari, toque em “Compartilhar” e depois em “Adicionar à Tela de Início”. Se aparecer “Abrir como App da Web”, deixe a opção ativada.</p>
            <p>Você precisa de internet para acessar as finanças.</p>
          </div>
        </details>
      )}
    </div>
  );
}
