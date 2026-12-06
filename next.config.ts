import type { NextConfig } from "next";

const s3PublicPattern = (() => {
  if (!process.env.S3_PUBLIC_URL) return null;
  try {
    const url = new URL(process.env.S3_PUBLIC_URL);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return { protocol: url.protocol.slice(0, -1) as "https" | "http", hostname: url.hostname, ...(url.port ? { port: url.port } : {}), pathname: "/**" };
  } catch { return null; }
})();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: {
    root: process.cwd(),
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }, ...(s3PublicPattern ? [s3PublicPattern] : [])],
  },
};

export default nextConfig;
