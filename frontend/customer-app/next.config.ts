import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@servease/shared-ui',
    'three',
    '@react-three/fiber',
    '@react-three/drei'
  ],
};

export default nextConfig;
