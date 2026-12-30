import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import { generateSeoFiles } from './scripts/seo-files.mjs';
import { createApiApp } from './server/app.mjs';

const rootDir = import.meta.dirname;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'locapola-midtrans-api',
        configureServer(server) {
          const api = createApiApp();
          server.middlewares.use((req, res, next) => {
            if ((req.url || '').startsWith('/api/')) {
              api(req as Parameters<typeof api>[0], res as Parameters<typeof api>[1], next);
              return;
            }
            next();
          });
        },
      },
      {
        name: 'locapola-seo-files',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const pathname = (req.url || '').split('?', 1)[0];
            const fileName = pathname === '/robots.txt' ? 'robots.txt' : pathname === '/sitemap.xml' ? 'sitemap.xml' : null;
            if (!fileName) return next();
            res.statusCode = 200;
            res.setHeader('Content-Type', fileName === 'sitemap.xml' ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8');
            res.end(generateSeoFiles()[fileName]);
          });
        },
        generateBundle() {
          const files = generateSeoFiles();
          for (const [fileName, source] of Object.entries(files)) {
            this.emitFile({ type: 'asset', fileName, source });
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('demoData')) return 'demo-data';
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
      // Preview hosts are dynamic in the development sandbox.
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
