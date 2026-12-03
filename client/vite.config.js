import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';

export default defineConfig({
  plugins: [uni()],
  build: {
    sourcemap: false,
    // 提交内存紧张：用 esbuild 压缩（比 terser 峰值占用低），并关闭 Rollup 并行
    minify: 'esbuild',
    rollupOptions: {
      maxParallelFileOps: 1
    }
  },
  server: {
    host: '0.0.0.0',          // 允许手机/局域网访问
    port: 5180,               // 避开 admin 用的 5173
    strictPort: false,        // 5180 被占时自动换
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true
      },
      '/english-api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true
      },
      '/english': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true
      }
    }
  }
});
