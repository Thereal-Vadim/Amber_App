"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function InviteQr({ url, size = 96 }: { url: string; size?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(url, {
      width: size * 2,
      margin: 1,
      color: { dark: "#111111", light: "#ffffff" },
    }).then((dataUrl) => {
      if (active) setSrc(dataUrl);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [url, size]);

  if (!src) {
    return <span style={{ width: size, height: size }} className="inline-block rounded-2xl bg-white" />;
  }
  return <img src={src} alt="QR-код приглашения" width={size} height={size} className="block rounded-xl" />;
}
