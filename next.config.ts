import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import TerserPlugin from 'terser-webpack-plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  webpack: (config, { isServer, dev }) => {
    // 仅在生产环境构建时启用混淆
    if (!dev && !isServer) {
      // 确保 optimization.minimizer 数组存在
      config.optimization.minimizer = [];

      // 添加自定义 Terser 配置
      config.optimization.minimizer.push(
        new TerserPlugin({
          terserOptions: {
            // 启用变量名混淆（对属性名也有效）
            mangle: {
              properties: {
                // 你可以使用正则表达式来匹配需要保留的属性名
                // 例如：保留以“_”开头的属性名（通常被认为是私有属性）
                reserved: ['^_'],
                // 或明确列出需要保留的关键属性名，防止被混淆后导致功能错误
                keep_quoted: true, // 保护引号内的属性名（如 { "myKey": value }）
              },
            },
            // 保留类名（某些库依赖类名，如Typegoose的Discriminator[citation:2]）
            keep_classnames: true,
            // 保留函数名（便于调试，但会降低混淆度）
            keep_fnames: false,
          },
          extractComments: false, // 移除注释
        }),
      );
    }
    return config;
  },
};

export default withNextIntl(nextConfig);
