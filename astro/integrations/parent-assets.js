import { createReadStream, existsSync, statSync, cpSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const assetsRoot = fileURLToPath(new URL('../../assets', import.meta.url));

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
};

/** 开发时直接提供仓库根目录的 assets，构建时复制进 dist，不改动原文件。 */
export function parentAssets() {
  return {
    name: 'parent-assets',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const raw = decodeURIComponent((req.url ?? '').split('?')[0]);
          if (!raw.startsWith('/assets/')) return next();

          const relative = raw.slice('/assets/'.length);
          const file = path.normalize(path.join(assetsRoot, relative));
          if (!file.startsWith(assetsRoot) || !existsSync(file) || !statSync(file).isFile()) {
            return next();
          }

          res.setHeader('Content-Type', MIME[path.extname(file)] ?? 'application/octet-stream');
          createReadStream(file).pipe(res);
        });
      },
      'astro:build:done': ({ dir }) => {
        cpSync(assetsRoot, fileURLToPath(new URL('assets', dir)), { recursive: true });
      },
    },
  };
}
