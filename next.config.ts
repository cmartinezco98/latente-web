import type { NextConfig } from 'next';

// Media is served from Vercel Blob in every deployed environment. The Blob
// pathnames mirror the repo (`assets/...`), so one origin covers all of them.
const assetBase = process.env.NEXT_PUBLIC_ASSET_BASE_URL;

if (process.env.VERCEL === '1' && !assetBase) {
  throw new Error(
    'NEXT_PUBLIC_ASSET_BASE_URL is required on Vercel: public/assets is served from Vercel Blob.'
  );
}

const nextConfig: NextConfig = {
  // A stray package-lock.json outside this repo makes Next infer the wrong
  // workspace root. Pin it to this directory so Turbopack resolves/watches here.
  turbopack: {
    root: process.cwd(),
  },
  // Allow testing the dev server from other devices on the local network.
  allowedDevOrigins: ['192.168.1.9'],
  images: {
    // Local images served from /public are always allowed; Blob URLs need to be
    // allowlisted. Without a base (local dev) nothing remote is allowed.
    remotePatterns: assetBase
      ? [
          {
            protocol: 'https',
            hostname: new URL(assetBase).hostname,
            port: '',
            pathname: '/assets/**',
            search: '',
          },
        ]
      : [],
  },
};

export default nextConfig;
