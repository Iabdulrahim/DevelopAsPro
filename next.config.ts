import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Loaded with plain Node require on the server (PPTX + QR generation).
  serverExternalPackages: ["pptxgenjs", "qrcode"],
  // Brand images read from disk by the PPTX generator must ship with the serverless function.
  outputFileTracingIncludes: {
    "/api/presentation": ["./assets/ppt/**/*"],
  },
};

export default nextConfig;
