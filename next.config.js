/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    // Handle TensorFlow.js and Teachable Machine dependencies
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        stream: false,
        util: false,
        buffer: false,
        encoding: false,
      };
    }
    
    // Handle node-fetch module resolution
    config.resolve.alias = {
      ...config.resolve.alias,
      'node-fetch': require.resolve('node-fetch'),
    };
    
    return config;
  },
  experimental: {
    esmExternals: 'loose',
  },
};

module.exports = nextConfig;