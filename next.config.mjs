const PRIVATE_PATHS = [
  "/dashboard/:path*",
  "/websites/:path*",
  "/audits/:path*",
  "/settings/:path*",
  "/billing/:path*",
  "/forgot-password",
  "/reset-password",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path((?!dashboard|websites|audits|settings|billing|forgot-password|reset-password|api).*)",
        headers: [{ key: "X-Robots-Tag", value: "index, follow" }],
      },
      ...PRIVATE_PATHS.map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ];
  },
};

export default nextConfig;
