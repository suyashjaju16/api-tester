/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@api-tester/openapi-core', '@api-tester/testgen'],
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };
    return config;
  },
};

module.exports = nextConfig;
