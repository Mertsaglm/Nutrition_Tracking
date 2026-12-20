const path = require('path')

// Next 14, npm workspaces ile köke taşınan SWC paketlerini apps/web altında arıyor.
// Yalnızca tüm platform sürümleri kilit dosyasında doğrulandığında yamayı atla.
const lock = require('../../package-lock.json').packages
const swc = Object.entries(require('next/package.json').optionalDependencies || {}).filter(
  ([name]) => name.startsWith('@next/swc-')
)
if (swc.length && swc.every(([name, version]) => lock[`node_modules/${name}`]?.version === version)) {
  process.env.NEXT_IGNORE_INCORRECT_LOCKFILE = '1'
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Transpile the workspace packages (they ship raw TS/ESM source).
  transpilePackages: ['@nutrition/core', '@nutrition/tokens'],
  reactStrictMode: true,
  // Monorepo kökünü bildir (dosya izleme + lockfile uyarılarını giderir).
  experimental: {
    outputFileTracingRoot: path.join(__dirname, '../../'),
  },
  // Lint ayrı bir adım (`npm run lint`); production build'de çalıştırma.
  // Monorepo'da eslint-config-next parser çözümü kararsız olabildiği için
  // Vercel build'ini deterministik ve hızlı tutmak adına devre dışı.
  // Tip güvenliği korunur: tsc build sırasında yine de hataları yakalar.
  eslint: {
    ignoreDuringBuilds: true,
  },
}

module.exports = nextConfig
