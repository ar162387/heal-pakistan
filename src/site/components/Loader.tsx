import { useEffect, useLayoutEffect, useRef } from "react";
import type { QueryClient } from "@tanstack/react-query";

// site.html renders the full-page loader (#heal-loader) before any script runs,
// so it is on screen from the first paint. Its art is cloned here once, before
// the overlay is ever removed, and reused for every inline loader.
const overlayId = "heal-loader";
const pageTemplate = document.getElementById(overlayId)?.cloneNode(true) as HTMLElement | undefined;
const art = pageTemplate?.querySelector(".hl-art");
const minimumMs = 900; // since navigation start, so the animation reads as intended rather than flickering

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function visibleImages() {
  const images = [...document.querySelectorAll<HTMLImageElement>("#heal-site img")].filter((img) => {
    if (img.complete) return false;
    const box = img.getBoundingClientRect();
    return box.bottom > 0 && box.top < innerHeight && box.width > 0;
  });
  return Promise.all(
    images.map((img) => new Promise((resolve) => {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true });
    })),
  );
}

export function hidePageLoader() {
  const el = document.getElementById(overlayId);
  if (!el || el.classList.contains("hl--done")) return;
  el.classList.add("hl--done");
  el.setAttribute("aria-hidden", "true");
}

export function showPageLoader() {
  let el = document.getElementById(overlayId);
  if (!el && pageTemplate) {
    el = pageTemplate.cloneNode(true) as HTMLElement;
    el.classList.add("hl--done");
    document.body.prepend(el);
    void el.offsetWidth; // start from the hidden state so it fades in
  }
  el?.removeAttribute("aria-hidden");
  el?.classList.remove("hl--done");
}

/** Hides the full-page loader once the page's data and visible pictures are in. */
function settle(client: QueryClient) {
  let finished = false;
  const finish = async () => {
    if (finished) return;
    finished = true;
    unsubscribe();
    clearTimeout(cap);
    await Promise.race([visibleImages(), wait(2500)]);
    await wait(minimumMs - performance.now());
    hidePageLoader();
  };
  const check = () => setTimeout(() => client.isFetching() === 0 && void finish(), 60);
  const unsubscribe = client.getQueryCache().subscribe(check);
  const cap = setTimeout(finish, 10_000);
  check();
}

/** Rendered after the page, so its effect runs once every page query has started. */
export function PageReady({ client }: { client: QueryClient }) {
  useEffect(() => settle(client), [client]);
  return null;
}

/** Shows the loader as soon as a link to another public page is followed. */
export function watchNavigation() {
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || /^\/admin(\/|$)/.test(url.pathname)) return;
    if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return; // files such as PDFs and images
    if (url.pathname === location.pathname && url.search === location.search) return; // same-page anchors
    showPageLoader();
  });
  // Pages restored from the back/forward cache never reload, so clear the loader.
  addEventListener("pageshow", (event) => event.persisted && hidePageLoader());
}

/** The same loader, sized for a section of a page. */
export function HealLoader({ label = "Loading", size }: { label?: string; size?: "sm" }) {
  const holder = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (art && holder.current && !holder.current.firstChild) holder.current.append(art.cloneNode(true));
  }, []);
  return (
    <div className={"hl hl--inline" + (size ? " hl--" + size : "")} role="status">
      <div ref={holder} className="hl-holder" aria-hidden="true" />
      <p className="hl-label">{label}</p>
    </div>
  );
}
