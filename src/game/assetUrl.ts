/**
 * Resolves public asset URLs (e.g. "/assets/sprites/foo.png") against Vite's configured
 * BASE_URL so the game loads all sprites, maps, and storyboards cleanly on:
 * - Local dev & AI Studio preview ("/")
 * - GitHub Pages subpath ("/qahwet-el-moallem/")
 * - Capacitor Android WebView ("/")
 */
export function getBaseUrl(): string {
  const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  return metaEnv?.BASE_URL || '/';
}

export function resolveAssetUrl(path: string, baseUrl: string = getBaseUrl()): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/i.test(path)) {
    return path;
  }
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  if (normalizedBase === '/' || normalizedBase === './') {
    return path.startsWith('/') ? (normalizedBase === './' ? `./${path.slice(1)}` : path) : `${normalizedBase}${path}`;
  }
  if (path.startsWith(normalizedBase)) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${cleanPath}`;
}
