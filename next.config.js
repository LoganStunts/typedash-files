
const withPWA = require("@ducanh2912/next-pwa").default({
  dest: "public",
  disable: process.env.NODE_ENV === 'development',
  reloadOnOnline: true,
  workboxOptions: {
    disableDevLogs: true,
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
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    // This property is currently empty but kept for potential future use.
  },
  outputFileTracingRoot: require('path').join(__dirname, './'),
  // This is required to allow the development server to be accessed from the cloud environment.
  allowedDevOrigins: ["https://*.cloudworkstations.dev"],
};

module.exports = withPWA(nextConfig);
