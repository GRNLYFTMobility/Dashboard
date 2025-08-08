/** @type {import('next').NextConfig} */
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const nextConfig = {
  /* config options here */
  env: {
    // Add dummy environment variables for build time
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://example.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy_anon_key',
    NEXT_PUBLIC_ADMIN_URL: process.env.NEXT_PUBLIC_ADMIN_URL || 'https://admin.lyftindia.in',
    NEXT_PUBLIC_RIDER_APP_URL: process.env.NEXT_PUBLIC_RIDER_APP_URL || 'https://rider.lyftindia.in',
    NEXT_PUBLIC_DRIVER_APP_URL: process.env.NEXT_PUBLIC_DRIVER_APP_URL || 'https://driver.lyftindia.in',
    NEXT_PUBLIC_APPLICATION_MODE: process.env.NEXT_PUBLIC_APPLICATION_MODE || 'production',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  // Enable production optimizations
  reactStrictMode: true,
  poweredByHeader: false,
  // If your app is intended to be deployed at a subpath
  // basePath: '/admin',
  // Configure headers for security and CORS
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          }
        ],
      },
      // Set CORS headers for API routes
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            // Default to admin panel domain
            value: process.env.NEXT_PUBLIC_ADMIN_URL || 'https://admin.lyftindia.in'
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization, x-user-id'
          },
          {
            key: 'Access-Control-Allow-Credentials',
            value: 'true'
          }
        ]
      }
    ];
  },
  // Configure webpack to reduce bundle size
  webpack: (config, { dev, isServer }) => {
    // Only run in production client builds
    if (!dev && !isServer) {
      // Split chunks more aggressively for better caching
      config.optimization.splitChunks = {
        chunks: 'all',
        minSize: 20000,
        maxSize: 244000,
        minChunks: 1,
        maxAsyncRequests: 30,
        maxInitialRequests: 30,
        automaticNameDelimiter: '~',
        cacheGroups: {
          defaultVendors: {
            test: /[\\/]node_modules[\\/]/,
            priority: -10,
            reuseExistingChunk: true,
          },
          default: {
            minChunks: 2,
            priority: -20,
            reuseExistingChunk: true,
          },
        },
      };
    }
    return config;
  },
  // Server-side compression
  compress: true,
  // Runtime configuration
  productionBrowserSourceMaps: false, // Disable source maps in production
  swcMinify: true, // Enable SWC minification (better than Terser)
};

module.exports = withBundleAnalyzer(nextConfig); 