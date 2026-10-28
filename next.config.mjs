/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    agentUpgrade: 'security',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'www.yamaha-motor-india.com',
      },
      {
        protocol: 'https',
        hostname: 'ev.yamaha-motor-india.com',
      },
    ],
    unoptimized: true,
  },
};

export default nextConfig;
