import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // Same-origin in development, as in production where CloudFront fronts both.
    // So there is no CORS to configure.
    proxy: { '/v1': 'http://localhost:3000' },
  },
});
