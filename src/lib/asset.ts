const ASSET_BASE = (import.meta.env.VITE_ASSET_BASE_URL ?? '').trim().replace(/\/$/, '');

/**
 * Resolves a product image path into a usable URL.
 * Absolute URLs are returned untouched; local paths get the optional asset
 * base prefix (handy when the backend serves uploaded images).
 */
export function assetUrl(path: string | null | undefined): string | null {
  if (!path || !path.trim()) return null;
  const value = path.trim();
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:')) return value;
  const suffix = value.startsWith('/') ? value : `/${value}`;
  return `${ASSET_BASE}${suffix}`;
}
