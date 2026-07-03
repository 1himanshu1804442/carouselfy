import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // Why proxy configuration: Proxies any API calls starting with /api to the local Spring Boot backend 
      // running at http://localhost:8080. This simplifies local development URL schemes and handles 
      // cookie or path routing uniformly without configuring absolute backend URLs directly in the UI code.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      }
    }
  }
});
