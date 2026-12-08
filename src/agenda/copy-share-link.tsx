"use client";

import { useState } from "react";

export function CopyShareLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  return <><button className="plain-action" type="button" onClick={async () => {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setCopied(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }}>{copied ? "Tersalin" : "Salin link"}</button>{failed && <a className="text-link" href={path} target="_blank" rel="noreferrer">Buka link</a>}</>;
}
