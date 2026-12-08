"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentLoadingTask } from "pdfjs-dist";

export function PdfPreview({ path, name }: { path: string; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const element = canvas.current;
    let disposed = false;
    let task: PDFDocumentLoadingTask | undefined;

    async function render() {
      const pdf = await import("pdfjs-dist");
      if (!element || disposed) return;
      pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      task = pdf.getDocument({ url: path, disableFontFace: true });
      const document = await task.promise;
      const page = await document.getPage(1);
      if (disposed) return;
      const original = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 1000 / original.width });
      element.width = Math.ceil(viewport.width);
      element.height = Math.ceil(viewport.height);
      await page.render({ canvas: element, viewport }).promise;
      if (!disposed) setState("ready");
    }

    void render().catch(() => { if (!disposed) setState("error"); });
    return () => {
      disposed = true;
      void task?.destroy();
    };
  }, [path]);

  return <div className="pdf-preview">
    <a href={path} target="_blank" rel="noreferrer" aria-label={`Buka PDF lengkap: ${name}`} hidden={state !== "ready"}>
      <canvas ref={canvas} />
    </a>
    {state === "loading" && <p className="muted" role="status">Memuat PDF…</p>}
    {state === "error" && <a className="text-link" href={path} target="_blank" rel="noreferrer">Buka PDF</a>}
  </div>;
}
