import { useEffect, useLayoutEffect, useRef } from "react";
import type { QueryClient } from "@tanstack/react-query";

// site.html renders the full-page loader (#heal-loader) before any script runs,
// so it is on screen from the first paint of a visit. Later pages in the same
// visit hide it (the hl-seen class) and load their sections in place instead.
// Its art is cloned here once and reused for every inline loader.
const overlayId = "heal-loader";
const art = document.querySelector(`#${overlayId} .hl-art`)?.cloneNode(true) as Element | undefined;
const minimumMs = 900; // since navigation start, so the animation reads as intended rather than flickering
export const firstPageOfVisit = !document.documentElement.classList.contains("hl-seen");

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
  try {
    sessionStorage.setItem("heal-loaded", "1");
  } catch {
    // Storage may be unavailable (private mode); the splash then shows on each page.
  }
}

/** Hides the full-page loader once the page's data and visible pictures are in. */
function settle(client: QueryClient) {
  let finished = false;
  const finish = async () => {
    if (finished) return;
    finished = true;
    unsubscribe();
    clearTimeout(cap);
    if (firstPageOfVisit) {
      await Promise.race([visibleImages(), wait(2500)]);
      await wait(minimumMs - performance.now());
    }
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
