/** @type {import('next').NextConfig} */
const nextConfig = { output: 'export', basePath: '/manager', assetPrefix: '/manager', images: { unoptimized: true }, trailingSlash: true };
nextConfig.eslint = { ignoreDuringBuilds: true };
nextConfig.outputFileTracingRoot = require('path').resolve(__dirname, "..");
module.exports = nextConfig;
