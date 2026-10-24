import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Loaded with plain Node require on the server (PPTX + QR generation).
  serverExternalPackages: ["pptxgenjs", "qrcode"],
  // Brand images read from disk by the PPTX generators must ship with the serverless functions.
  outputFileTracingIncludes: {
    "/api/presentation": ["./assets/ppt/**/*"],
    "/api/abp/presentation": ["./assets/ppt/**/*"],
  },
  // Development logging prints Server Function arguments; admin actions receive passwords, which
  // must never appear in any log.
  logging: { serverFunctions: false },
  // QIIB pages lived at /session/... before App Studio became multi-course. Old links and
  // bookmarks keep working (query strings such as ?complete=1 are passed through).
  async redirects() {
    return [
      { source: "/session/:session", destination: "/courses/qiib/session/:session", permanent: false },
      { source: "/session/:session/:step", destination: "/courses/qiib/session/:session/:step", permanent: false },
    ];
  },
};

export default nextConfig;
