import redirects from './redirects.js'

const NEXT_PUBLIC_SERVER_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined || process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    // Vercel Analytics and Speed Insights load their scripts from /_vercel/*,
    // which only exists on a Vercel deployment. Anywhere else (next start on a
    // laptop) that request returns the HTML 404 page and the browser throws
    // "Unexpected token '<'", so the tags render only on Vercel builds.
    NEXT_PUBLIC_ON_VERCEL: process.env.VERCEL ? '1' : '',
  },
  turbopack: {
    // Turbopack configuration options can go here
  },
  images: {
    remotePatterns: [
      ...[NEXT_PUBLIC_SERVER_URL /* 'https://example.com' */].map((item) => {
        const url = new URL(item)

        return {
          hostname: url.hostname,
          protocol: url.protocol.replace(':', ''),
        }
      }),
      {
        hostname: 'avatars.githubusercontent.com',
        protocol: 'https',
      },
      {
        hostname: 'media.focusmate.com',
        protocol: 'https',
      },
    ],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    qualities: [75, 85],
    formats: ['image/webp'],
    minimumCacheTTL: 60,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  reactStrictMode: true,
  transpilePackages: ['three'],
  skipTrailingSlashRedirect: true,
  async redirects() {
    const importedRedirects = await redirects()
    return [
      ...importedRedirects,
      {
        source: '/gsoc-2024/stingray-explorer',
        destination: '/open-source/stingray-explorer',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/ingest/static/:path*',
        destination: 'https://us-assets.i.posthog.com/static/:path*',
      },
      {
        source: '/ingest/:path*',
        destination: 'https://us.i.posthog.com/:path*',
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/links',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
      {
        source: '/links/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
      {
        // The page and its PDF.
        source: '/passport-help/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
    ]
  },
  allowedDevOrigins: [
    "192.168.0.12:3000",
    "localhost:3000",
  ],
}

export default nextConfig
