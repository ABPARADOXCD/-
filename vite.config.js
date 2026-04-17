/*
 * 文件名：frontend/vite.config.js
 * 功能：打通前后端通信的跨域桥梁
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/postcss'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // 只要前端请求 /api，就偷偷转发给后端的 8000 端口
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      }
    }
  }
})