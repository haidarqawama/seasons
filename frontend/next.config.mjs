/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    // Foto produk dikompres lokal sebelum masuk public/, jadi optimasi
    // runtime tidak diperlukan dan menghindari isu sharp/domain lokal.
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // frame-ancestors menutup clickjacking; isi CSP hanya directive ini
          // agar tidak memblokir script/style Next.js.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          // HSTS: browser hanya menghormatinya atas HTTPS, jadi aman
          // walau port 3000 masih bisa diakses langsung sementara.
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        ],
      },
    ];
  },
};

export default nextConfig;
