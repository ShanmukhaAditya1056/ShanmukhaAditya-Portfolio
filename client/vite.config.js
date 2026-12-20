import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import seo from './seo.plugin.js';
import vercel from './vercel.json' with { type: 'json' };

// `vite preview` sends the production headers, so the end-to-end tests run under the real CSP.
const headers = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));

export default defineConfig({
  plugins: [react(), tailwindcss(), seo()],
  preview: { headers },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
