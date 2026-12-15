"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function JoinRedirectPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();

  useEffect(() => {
    const raw = String(params?.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (raw.length === 6 && typeof window !== "undefined") {
      window.sessionStorage.setItem("amber_pending_join_code", raw);
    }
    router.replace("/");
  }, [params, router]);

  return (
    <div className="grid min-h-dvh place-items-center bg-[#0f0c0a] text-white">
      <p className="text-sm text-white/70">Открываем приглашение…</p>
    </div>
  );
}
