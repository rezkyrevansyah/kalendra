"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

const maxWaitMs = 20_000;

type State = "loading" | "done" | "idle";
type Timers = { trickle?: number; hide?: number; limit?: number };

function isInternalNavigation(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return false;
  const next = new URL(link.href);
  if (next.origin !== location.origin) return false;
  return next.pathname + next.search !== location.pathname + location.search;
}

function paint(bar: HTMLElement, value: number, state: State) {
  bar.style.setProperty("--progress", `${value}%`);
  bar.dataset.state = state;
}

function stop(timers: Timers) {
  window.clearInterval(timers.trickle);
  window.clearTimeout(timers.hide);
  window.clearTimeout(timers.limit);
}

function begin(bar: HTMLElement, timers: Timers) {
  stop(timers);
  let value = 8;
  paint(bar, value, "loading");
  // Gerak melambat mendekati 90 persen, lalu menunggu halaman selesai.
  timers.trickle = window.setInterval(() => { value += (90 - value) * 0.08; paint(bar, value, "loading"); }, 200);
  timers.limit = window.setTimeout(() => end(bar, timers), maxWaitMs);
}

function end(bar: HTMLElement, timers: Timers) {
  stop(timers);
  if (bar.dataset.state !== "loading") return;
  paint(bar, 100, "done");
  timers.hide = window.setTimeout(() => paint(bar, 0, "idle"), 450);
}

function Bar() {
  const bar = useRef<HTMLDivElement>(null);
  const timers = useRef<Timers>({});
  const route = `${usePathname()}?${useSearchParams()}`;

  useEffect(() => {
    const element = bar.current, active = timers.current;
    if (!element) return;
    const start = (event: MouseEvent) => { if (isInternalNavigation(event)) begin(element, active); };
    document.addEventListener("click", start, true);
    return () => { document.removeEventListener("click", start, true); stop(active); };
  }, []);

  useEffect(() => {
    if (bar.current) end(bar.current, timers.current);
  }, [route]);

  return <div ref={bar} className="route-progress" data-state="idle" aria-hidden />;
}

export function RouteProgress() {
  return <Suspense fallback={null}><Bar /></Suspense>;
}
