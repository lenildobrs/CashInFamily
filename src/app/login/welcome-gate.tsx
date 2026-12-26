"use client";

import { useState, type ReactNode } from "react";

export function WelcomeGate({ welcome, children, startOpen }: { welcome: ReactNode; children: ReactNode; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <>
      {open ? null : (
        <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col md:hidden">
          {welcome}
          <div className="fh-rise fh-d5 mt-auto pt-6">
            <button type="button" onClick={() => setOpen(true)} className="h-14 w-full cursor-pointer rounded-full bg-lime text-sm font-extrabold tracking-[0.06em] uppercase">Entrar com e-mail e senha</button>
            <p className="mx-4 mt-6 text-center text-xs leading-5 text-muted-foreground">Acesso exclusivo da família, com verificação em duas etapas.</p>
          </div>
        </div>
      )}
      <div className={open ? undefined : "hidden md:block"}>{children}</div>
    </>
  );
}
