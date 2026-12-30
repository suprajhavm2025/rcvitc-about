import type { NextConfig } from "next";

const config: NextConfig = {
  images: { loader: "custom", loaderFile: "./lib/image-loader.ts" },
  async redirects() {
    return [{ source: "/", destination: "/about", permanent: false }];
  },
};

export default config;
