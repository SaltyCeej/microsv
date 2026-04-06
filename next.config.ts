import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    // Suppress "multiple lockfiles" warning when microsv/ lives inside a
    // parent repo that also has a package-lock.json
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
