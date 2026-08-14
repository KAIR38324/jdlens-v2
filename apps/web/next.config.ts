import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @jdlens/ui 以 TS 源码形式分发（exports 指向 src/*.ts），由 Next 转译
  transpilePackages: ["@jdlens/ui"],
};

export default nextConfig;
