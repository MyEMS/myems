import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

// myems-api writes uploaded files to UPLOAD_PATH (default
// /var/www/myems-admin/upload/). The admin UI downloads them from /upload/{uuid}.
function resolveUploadDir() {
  if (process.env.VITE_UPLOAD_DIR) {
    return path.resolve(process.env.VITE_UPLOAD_DIR);
  }
  const candidates = [
    '/var/www/myems-admin/upload',
    path.resolve(rootDir, '../myems-admin/upload'),
    path.resolve(rootDir, 'upload')
  ];
  return candidates.find((dir) => fs.existsSync(dir)) || candidates[0];
}

function serveUploadFile(uploadDir, req, res, next) {
  if (!req.url || (req.url !== '/upload' && !req.url.startsWith('/upload/'))) {
    next();
    return;
  }

  const rawPath = decodeURIComponent((req.url.split('?')[0] || '').slice('/upload/'.length));
  // Uploaded objects are stored as a single UUID segment with no extension.
  if (!rawPath || rawPath.includes('/') || rawPath.includes('\\') || rawPath === '.' || rawPath === '..') {
    res.statusCode = 404;
    res.end();
    return;
  }

  const filePath = path.resolve(uploadDir, rawPath);
  const uploadRoot = path.resolve(uploadDir);
  if (filePath !== uploadRoot && !filePath.startsWith(uploadRoot + path.sep)) {
    res.statusCode = 404;
    res.end();
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.statusCode = 404;
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(stat.size));
    fs.createReadStream(filePath).pipe(res);
  });
}

function serveUploadDir() {
  const uploadDir = resolveUploadDir();
  const middleware = (req, res, next) => serveUploadFile(uploadDir, req, res, next);
  return {
    name: 'serve-upload-dir',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), serveUploadDir()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    // Dev runs on 8009 so it never clashes with the production Nginx site
    // (README example listens on 8002); strictPort makes a busy port fail
    // loudly instead of silently switching to another port.
    port: 8002,
    strictPort: true,
    proxy: {
      // Proxy /api to myems-api (default http://127.0.0.1:8000/) to avoid CORS,
      // same strategy as recommended in myems-admin/app/api.js
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000/',
        changeOrigin: true,
        // myems-api routes are mounted at root (e.g. /users/login), strip the /api prefix
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
