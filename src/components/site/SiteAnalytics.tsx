"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type Event = { k: string; p: string; l?: string; r?: string };

/** Sends one event to /api/track; survives the page being closed or left. */
export function track(k: string, l?: string) {
  send({ k, p: window.location.pathname, ...(l ? { l } : {}) });
}

let lastView = { p: "", at: 0 };

function send(e: Event) {
  // The same page view twice in a row within a second is one view (React re-running effects).
  if (e.k === "view") {
    if (lastView.p === e.p && Date.now() - lastView.at < 1000) return;
    lastView = { p: e.p, at: Date.now() };
  }
  const body = JSON.stringify(e);
  try {
    if (navigator.sendBeacon?.("/api/track", new Blob([body], { type: "text/plain" }))) return;
  } catch {}
  fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
}

/**
 * Site statistics (admin «Статистика»): a page view on every page, plus clicks
 * on elements marked `data-track="kind"` (with `data-track-label`) and on
 * links that leave the site. No cookies, nothing stored in the browser.
 */
export function SiteAnalytics() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    // The referrer only means something on the first page of the visit.
    send({ k: "view", p: pathname, ...(first.current && document.referrer ? { r: document.referrer } : {}) });
    first.current = false;
  }, [pathname]);

  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      const el = ev.target instanceof Element ? ev.target : null;
      if (!el) return;
      const marked = el.closest<HTMLElement>("[data-track]");
      if (marked) {
        track(marked.dataset.track!, marked.dataset.trackLabel);
        return;
      }
      const a = el.closest<HTMLAnchorElement>("a[href]");
      if (!a) return;
      if (a.protocol === "mailto:") return track("mailto");
      if (a.protocol === "tel:") return track("phone");
      if (/^https?:$/.test(a.protocol) && a.host !== window.location.host) {
        track("outbound", a.hostname.replace(/^www\./, ""));
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
