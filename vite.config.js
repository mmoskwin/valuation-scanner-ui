import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy API requests to the Spring backend on 127.0.0.1:8080 so the SPA works
// regardless of which port Vite ends up on (5173, 5174, …).
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
});
