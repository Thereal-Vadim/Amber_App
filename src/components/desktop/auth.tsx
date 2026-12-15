"use client";

import { useEffect, useState } from "react";
import { signInWithGoogle } from "@/lib/auth";
import { useEmbersStore } from "@/store/useEmbersStore";
import { cn } from "../EmbersApp";
import { Button, Icon } from "./ui";

export function DesktopAuth() {
  const open = useEmbersStore((s) => s.openSheet);
  const setJoinCode = useEmbersStore((s) => s.setJoinCode);
  const joinByCode = useEmbersStore((s) => s.joinByCode);
  const setAuthBusy = useEmbersStore((s) => s.setAuthBusy);
  const setNotice = useEmbersStore((s) => s.setNotice);
  const busy = useEmbersStore((s) => s.authBusy);
  const error = useEmbersStore((s) => s.joinError);
  const [code, setCode] = useState("");
  useEffect(() => {
    if (typeof window !== "undefined") {
      const pending = window.sessionStorage.getItem("amber_pending_join_code");
      if (pending) setCode(pending);
    }
  }, []);
  const join = () => {
    const found = code.toUpperCase().match(/[A-Z0-9]{6}/g)?.at(-1) ?? code;
    setJoinCode(found);
    joinByCode(found);
  };
  const signGoogle = async () => {
    if (busy) return;
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const c = (err as { code?: string }).code;
      if (c !== "auth/popup-closed-by-user" && c !== "auth/cancelled-popup-request") {
        setNotice(err instanceof Error ? err.message : "Не удалось войти");
      }
    } finally {
      setAuthBusy(false);
    }
  };
  return <div className="bg-hero relative flex h-full items-center overflow-hidden px-[clamp(48px,7vw,120px)]">
    <div className="flex min-w-0 flex-1 flex-col items-start pr-12">
      <span className="glass-tint grid h-[104px] w-[104px] place-items-center rounded-[28px] text-ink"><Icon name="flame" size={48} /></span>
      <h1 className="mt-10 text-hero font-extrabold tracking-[-.03em]">Amber</h1>
      <h2 className="mt-5 text-headline font-semibold">Вся команда на одной карте</h2>
      <p className="mt-3 max-w-[420px] text-body leading-6 text-ink-2">Кто где, что делает и сколько осталось — в реальном времени на любом событии</p>
    </div>
    <section className="glass-tint w-[420px] shrink-0 rounded-panel p-8 shadow-[0_32px_80px_rgba(0,0,0,.2)]">
      <h2 className="text-[26px] font-bold tracking-[-.02em]">Войти</h2>
      <p className="mt-2 text-callout leading-5 text-ink-2">Создавайте события, собирайте команду и следите за ней с компьютера</p>
      <div className="mt-7 space-y-3">
        <Button tone="inverse" size="lg" className="w-full" onClick={() => void signGoogle()}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          {busy ? "Вход…" : "Войти через Google"}
        </Button>
        <Button tone="hero" size="lg" className="w-full" onClick={() => open("phone")}><Icon name="phone" size={18} />Войти по номеру</Button>
      </div>
      <div className="my-6 h-px bg-ink/15" />
      <p className="text-callout font-semibold">Есть код от организатора?</p>
      <form onSubmit={(event) => { event.preventDefault(); join(); }} className="mt-3 flex gap-2">
        <input aria-label="Код события" value={code} onChange={(event) => setCode(event.target.value)} placeholder="Код события, напр. 7KQ-24" className={cn("h-11 min-w-0 flex-1 rounded-full bg-black/20 px-4 text-callout uppercase outline-none placeholder:normal-case placeholder:text-ink-3 focus:ring-2 focus:ring-accent/50", error && "ring-2 ring-danger/60")} />
        <Button tone="primary" type="submit">Войти</Button>
      </form>
      {error && <p className="mt-2 px-4 text-footnote text-danger">{error}</p>}
      <p className="mt-6 text-footnote leading-4 text-ink-2">Продолжая, вы принимаете Условия использования<br />и Политику конфиденциальности</p>
    </section>
    <p className="absolute bottom-8 left-[clamp(48px,7vw,120px)] text-footnote text-ink-2">Amber работает и на телефоне — откройте ссылку из приглашения</p>
  </div>;
}