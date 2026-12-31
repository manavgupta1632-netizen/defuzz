import type { NextConfig } from 'next';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
if (basePath && !/^\/[a-zA-Z0-9_-]+$/.test(basePath)) {
  throw new Error("NEXT_PUBLIC_BASE_PATH must be empty or a single path such as /defuzz");
}
const config: NextConfig = {
  devIndicators: false,
  output: 'export',
  trailingSlash: true,
  basePath,
};
export default config;
