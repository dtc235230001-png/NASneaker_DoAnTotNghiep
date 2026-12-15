import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 9402,
    host: true,
    proxy: {
      '/products': 'http://127.0.0.1:9400',
      '/orders': 'http://127.0.0.1:9400',
      '/measure-foot': 'http://127.0.0.1:9400',
      '/uploads': 'http://127.0.0.1:9400',
    }
  }
})
