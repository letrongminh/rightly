import type { NextConfig } from 'next';

// Thư viện native phải nằm trong output standalone, cho ĐÚNG nền tảng đang build.
// better-sqlite3 13 dùng prebuilds/<platform>-<arch>.node; sqlite-vec tách package
// theo nền tảng (sqlite-vec-darwin-arm64/vec0.dylib, …).
const platformPackage = process.platform === 'win32' ? 'windows' : process.platform;
const librarySuffix =
  process.platform === 'win32' ? 'dll' : process.platform === 'darwin' ? 'dylib' : 'so';

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['better-sqlite3', 'sqlite-vec'],
  // Nút chỉ báo của chế độ dev che thanh mục dưới trên điện thoại.
  devIndicators: false,
  async headers() {
    return [
      {
        // Link ký `/issues/<số>?r=` không được rò mã sang nguồn khi bấm ra ngoài (07 §6.4).
        source: '/issues/:path*',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
      {
        source: '/',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=60, s-maxage=60' }],
      },
      {
        source: '/sources',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=300, s-maxage=300' }],
      },
    ];
  },
  outputFileTracingIncludes: {
    '/*': [
      `./node_modules/better-sqlite3/prebuilds/${process.platform}-${process.arch}.node`,
      `./node_modules/sqlite-vec-${platformPackage}-${process.arch}/package.json`,
      `./node_modules/sqlite-vec-${platformPackage}-${process.arch}/vec0.${librarySuffix}`,
      './migrations/**/*.sql',
    ],
  },
};

export default nextConfig;
