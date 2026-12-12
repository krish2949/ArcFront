/** Proxy /api/* to the FastAPI backend so the browser only talks to one origin. */
const BACKEND = process.env.BACKEND_URL || "http://localhost:8000";
module.exports = {
  reactStrictMode: true,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND}/api/:path*` }];
  },
};
