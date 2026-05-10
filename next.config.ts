import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /** Уменьшенный образ и быстрый старт на Railway / Docker */
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'knaipryjiqtuqrpspwfx.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/dac4m3u8d/**',
      },
    ],
  },
};

export default nextConfig;
