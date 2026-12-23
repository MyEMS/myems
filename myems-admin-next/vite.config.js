import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

function readEnv(mode) {
  return loadEnv(mode, rootDir, '');
}

// myems-api writes uploaded files to UPLOAD_PATH (default
// /var/www/myems-admin/upload/). The admin UI downloads them from /upload/{uuid}.
function resolveUploadDir(env) {
  if (env.VITE_UPLOAD_DIR) {
    return path.resolve(env.VITE_UPLOAD_DIR);
  }
  const candidates = [
    '/var/www/myems-admin/upload',
    path.resolve(rootDir, '../myems-admin/upload'),
    path.resolve(rootDir, 'upload')
  ];
  return candidates.find((dir) => fs.existsSync(dir)) || candidates[0];
}

function rejectUpload(res, status, description) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ title: 'API.ERROR', description }));
}

async function assertAdminSession(req, apiTarget) {
  const uuid = req.headers['user-uuid'];
  const token = req.headers['token'];
  if (!uuid || !token) {
    return { ok: false, status: 400, description: uuid ? 'API.INVALID_TOKEN' : 'API.INVALID_USER_UUID' };
  }

  const target = new URL('/spaces', apiTarget.endsWith('/') ? apiTarget : apiTarget + '/');
  try {
    const response = await fetch(target, {
      headers: {
        'USER-UUID': uuid,
        TOKEN: token
      }
    });
    if (response.ok) {
      return { ok: true };
    }
    let description = 'API.ADMINISTRATOR_SESSION_NOT_FOUND';
    try {
      const payload = await response.json();
      if (payload && payload.description) {
        description = payload.description;
      }
    } catch {
      // Keep the default session error when the API body is not JSON.
    }
    return { ok: false, status: response.status || 400, description };
  } catch {
    return { ok: false, status: 502, description: 'API.NETWORK_ERROR' };
  }
}

function serveUploadFile(uploadDir, apiTarget, req, res, next) {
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

  assertAdminSession(req, apiTarget).then((session) => {
    if (!session.ok) {
      rejectUpload(res, session.status, session.description);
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
  });
}

function serveUploadDir(env) {
  const uploadDir = resolveUploadDir(env);
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000/';
  const middleware = (req, res, next) => serveUploadFile(uploadDir, apiTarget, req, res, next);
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
export default defineConfig(({ mode }) => {
  const env = readEnv(mode);
  return {
    plugins: [vue(), serveUploadDir(env)],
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
          target: env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000/',
          changeOrigin: true,
          // myems-api routes are mounted at root (e.g. /users/login), strip the /api prefix
          rewrite: (requestPath) => requestPath.replace(/^\/api/, '')
        }
      }
    },
    preview: {
      port: 8002,
      strictPort: true
    },
    build: {
      outDir: 'dist',
      sourcemap: false
    }
  };
});
