import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  base: '/admin/',
  plugins: [react()],
  server: {
    port: 9401,
    host: true,
    allowedHosts: ['nasneaker.naot.me', 'localhost', '127.0.0.1'],
    proxy: {
      '/api': 'http://127.0.0.1:9400',
      '/products': 'http://127.0.0.1:9400',
      '/orders': 'http://127.0.0.1:9400',
      '/measure-foot': 'http://127.0.0.1:9400',
      '/uploads': 'http://127.0.0.1:9400'
    }
  }
});
