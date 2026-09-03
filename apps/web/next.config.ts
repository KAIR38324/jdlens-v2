import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 工作区包以 TS 源码形式分发（exports 指向 src/*.ts），由 Next 转译。
  transpilePackages: [
    "@jdlens/ui",
    "@jdlens/domain",
    "@jdlens/local-data",
    "@jdlens/contract-client",
  ],
  // 上述包内部使用 NodeNext 风格 `.js` 相对导入（指向 .ts 源码）；
  // Turbopack 不做 .js -> .ts 回退，因此显式使用 webpack 模式
  // （package.json 的 dev/build 带 --webpack）并配置 extensionAlias。
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ...(config.resolve.extensionAlias ?? {}),
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
};

export default nextConfig;
