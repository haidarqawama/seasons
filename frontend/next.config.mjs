/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    // Foto produk dikompres lokal sebelum masuk public/, jadi optimasi
    // runtime tidak diperlukan dan menghindari isu sharp/domain lokal.
    unoptimized: true,
  },
};

export default nextConfig;
