import type { NextConfig } from "next";
import oldSiteProducts from "./data/old-site-products.json";

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  async redirects() {
    const legacyPages = [
      ["/about-us", "/about"],
      ["/contact-us", "/contact"],
      ["/product-category/automotive-lubricants", "/lubricants"],
      ["/product-category/industrial-lubricants", "/lubricants"],
      ["/product-category/greases", "/lubricants"],
    ] as const;
    return [...legacyPages.flatMap(([source, destination]) => [
      { source, destination, statusCode: 301 },
      { source: `${source}/`, destination, statusCode: 301 },
    ]), ...oldSiteProducts.flatMap(product => {
      const path = new URL(product.sourceUrl).pathname.replace(/\/$/, "");
      return [path, `${path}/`].map(source => ({ source, destination: `/lubricants/${product.slug}`, statusCode: 301 }));
    })];
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "oltimo.co.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      }
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
