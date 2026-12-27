/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  experimental: {
    // The app runs behind preview proxies whose internal host differs from
    // the browser origin. Without these, Next.js aborts Server Actions
    // ("x-forwarded-host does not match origin") and signup/login break.
    serverActions: {
      allowedOrigins: ['*.space-z.ai', '*.fcapp.run', '*.onrender.com'],
    },
  },
};

export default nextConfig;
