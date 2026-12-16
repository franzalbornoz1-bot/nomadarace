import type { NextConfig } from "next";

const isStaticExport = process.env.STATIC_EXPORT === "1";
const pilotOrigin = process.env.NOMADA_APP_ENV === "development" && process.env.NOMADA_PILOT_URL
  ? new URL(process.env.NOMADA_PILOT_URL).origin
  : "";

const coverSource = process.env.NOMADA_APP_ENV === "development"
  ? "https://ijizlwmwcudqnhyxqito.supabase.co/storage/v1/object/sign/album-covers/"
  : "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isStaticExport ? { output: "export" } : {}),
  ...(!isStaticExport && { async headers() {
    const contentSecurityPolicy = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      ["img-src 'self' data: blob: https://images.unsplash.com https://www.google-analytics.com", pilotOrigin, coverSource].filter(Boolean).join(" "),
      ["connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com", pilotOrigin].filter(Boolean).join(" "),
      "worker-src 'self' blob:",
      "upgrade-insecure-requests",
    ].join("; ");

    return [{
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=()" },
      ],
    }];
  } }),
};

export default nextConfig;
