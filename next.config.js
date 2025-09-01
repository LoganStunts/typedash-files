
const withPWA = require("@ducanh2912/next-pwa").default({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  // cacheOnFrontEndNav: true, // This can cause issues with stale content.
  // aggressiveFrontEndNavCaching: true, // This is often the culprit for ChunkLoadErrors.
  reloadOnOnline: true,
  workboxOptions: {
    disableDevLogs: true,
    // A network-first strategy for navigation requests ensures the latest HTML is always fetched.
    runtimeCaching: [
      {
        urlPattern: ({ request }) => request.mode === 'navigate',
        handler: 'NetworkFirst',
        options: {
          cacheName: 'pages',
          networkTimeoutSeconds: 10,
          expiration: {
            maxEntries: 50,
            maxAgeSeconds: 30 * 24 * 60 * 60, // 30 Days
          },
        },
      },
    ],
  },
  fallbacks: {
    document: "/_offline",
  },
  pwa: {
    icon: {
      source: "/TD-512.png",
      sizes: [64, 96, 128, 192, 256, 384, 512],
    },
    manifest: {
      orientation: 'landscape'
    },
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

module.exports = withPWA(nextConfig);
