import { enforceSupabaseEnvironment } from './lib/config/supabase-environment.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Keep Turbopack scoped to this repository, not the parent C:\Core workspace.
  turbopack: { root: process.cwd() },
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

export default function config(phase) {
  // Development server: staging or local Supabase only.
  // Production build / server: NEXT_PUBLIC_APP_ENV must match the configured Supabase project.
  // Any other phase is a no-op. Logic and rules live in lib/config/supabase-environment.mjs.
  enforceSupabaseEnvironment(phase, process.env);
  return nextConfig;
}
