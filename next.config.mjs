/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typescript: {
    ignoreBuildErrors: false,
  },
  // Avatars and post media are user-uploaded to Supabase Storage and rendered with <img>;
  // static brand assets are small. Keep the image optimizer off until media moves to next/image.
  images: {
    unoptimized: true,
  },
  // The shared package is TypeScript source consumed via the @sinc/shared path alias.
  transpilePackages: ['@sinc/shared'],
};

export default nextConfig;
