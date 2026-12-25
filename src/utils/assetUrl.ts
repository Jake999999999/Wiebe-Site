/**
 * Resolve root-relative public asset paths (e.g. "/articles/faith.json", "/ght/ROM.json")
 * against Vite's configured BASE_URL so the app works identically both at "/"
 * (local dev, Express server, custom domain) and at "/<repo>/" (GitHub Pages project URLs).
 */
export function assetUrl(path: string): string {
  if (!path) return path;
  if (/^(?:https?:|mailto:|tel:|data:|blob:|#|\/\/)/i.test(path)) {
    return path;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (normalizedBase !== '/' && path.startsWith(normalizedBase)) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${cleanPath}`;
}

export const IS_STATIC_PAGES_BUILD = import.meta.env.VITE_STATIC_PAGES === 'true';
