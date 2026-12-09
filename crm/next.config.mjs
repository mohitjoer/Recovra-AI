/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The dev server is opened as both localhost and 127.0.0.1. Without this,
  // Next blocks the client bundle on 127.0.0.1 and the page never hydrates.
  allowedDevOrigins: ['127.0.0.1'],
};

export default nextConfig;
