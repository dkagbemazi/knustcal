/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // In dev, proxy /api/parse to the local Flask server (`python api/parse.py`).
    // In production, Vercel serves api/parse.py as a Python function natively.
    if (process.env.NODE_ENV === "development") {
      return [
        {
          source: "/api/parse",
          destination: "http://127.0.0.1:5328/api/parse",
        },
      ];
    }
    return [];
  },
};

export default nextConfig;
