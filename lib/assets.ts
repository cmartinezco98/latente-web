// Media lives in Vercel Blob. The Blob pathname mirrors the repo path
// (`assets/...`), so prefixing the store origin is enough to serve it.
// Without NEXT_PUBLIC_ASSET_BASE_URL the app falls back to the local /public
// files, which keeps `next dev` working before the first upload.
const RAW_BASE = process.env.NEXT_PUBLIC_ASSET_BASE_URL ?? '';
const ASSET_BASE = RAW_BASE.replace(/\/+$/, '');

export function assetUrl(path: string): string {
  if (!path.startsWith('/assets/')) return path;
  return ASSET_BASE ? `${ASSET_BASE}${path}` : path;
}

// Static project data carries asset paths inside plain objects and arrays.
// Walk it once at module load instead of wrapping every render site.
export function withAssetUrls<T>(value: T): T {
  if (typeof value === 'string') return assetUrl(value) as T;
  if (Array.isArray(value)) return value.map((item) => withAssetUrls(item)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, withAssetUrls(item)])
    ) as T;
  }
  return value;
}
