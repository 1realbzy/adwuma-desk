const cors = [{ key: "Access-Control-Allow-Origin", value: "*" }];
const sandboxCsp = [
  {
    key: "Content-Security-Policy",
    value: "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      { source: "/", headers: cors },
      { source: "/:path((?!router/).*)", headers: cors },
      { source: "/runtime/sandbox-worker.js", headers: sandboxCsp },
      { source: "/offices/:office/runtime/sandbox-worker.js", headers: sandboxCsp },
    ];
  },
  async rewrites() {
    return [
      { source: "/", destination: "/index.html" },
      { source: "/offices/orc", destination: "/offices/orc/index.html" },
      { source: "/offices/orc/", destination: "/offices/orc/index.html" },
      { source: "/offices/gra", destination: "/offices/gra/index.html" },
      { source: "/offices/gra/", destination: "/offices/gra/index.html" },
      { source: "/offices/assembly", destination: "/offices/assembly/index.html" },
      { source: "/offices/assembly/", destination: "/offices/assembly/index.html" },
      { source: "/offices/ssnit", destination: "/offices/ssnit/index.html" },
      { source: "/offices/ssnit/", destination: "/offices/ssnit/index.html" },
      { source: "/router/v1/chat/completions", destination: "/router/v1/chat/completions/" },
      { source: "/router/v1/models", destination: "/router/v1/models/" },
    ];
  },
};

export default nextConfig;
