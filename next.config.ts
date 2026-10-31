import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // A stray package-lock.json outside this repo makes Next infer the wrong
  // workspace root. Pin it to this directory so Turbopack resolves/watches here.
  turbopack: {
    root: process.cwd(),
  },
  // Allow testing the dev server from other devices on the local network.
  allowedDevOrigins: ['192.168.1.9'],
  images: {
    // Local images served from /public are always allowed; nothing extra needed.
    // Uncomment and add external hostnames if you later use remote images:
    // remotePatterns: [{ protocol: 'https', hostname: 'example.com' }],
  },
};

export default nextConfig;
