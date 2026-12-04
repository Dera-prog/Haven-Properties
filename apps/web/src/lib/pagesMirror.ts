const APP_ORIGIN = "https://haven-properties-sable.vercel.app";

const APP_ROUTE = /^\/(login|billing|tenant|app|portal|tasks|r|hero-lab)(\/|$)/;

export const isPagesMirror = import.meta.env.VITE_PAGES_MIRROR === "on";

export function installPagesMirror() {
  if (!isPagesMirror) return;

  const base = import.meta.env.BASE_URL;
  const withoutBase = (pathname: string) =>
    pathname.startsWith(base) ? `/${pathname.slice(base.length)}` : pathname;
  const handOff = (path: string) => window.location.replace(`${APP_ORIGIN}${path}`);

  const current = withoutBase(window.location.pathname);
  if (APP_ROUTE.test(current)) {
    handOff(`${current}${window.location.search}${window.location.hash}`);
    return;
  }

  document.addEventListener(
    "click",
    (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;

      const anchor = event.target instanceof Element ? event.target.closest("a") : null;
      const href = anchor?.getAttribute("href");
      if (!href) return;

      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      const path = withoutBase(url.pathname);
      if (!APP_ROUTE.test(path)) return;

      event.preventDefault();
      event.stopPropagation();
      handOff(`${path}${url.search}${url.hash}`);
    },
    true,
  );
}
