import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

dotenv.config();

const LOCAL_DEV_API_ROUTES: Record<string, string> = {
  '/api/parse-resume': '/api/parse-resume.ts',
  '/api/match-job': '/api/match-job.ts',
  '/api/nl-search': '/api/nl-search.ts',
};

const MAX_DEV_BODY_BYTES = 5 * 1024 * 1024; // Matches Vercel's ~4.5 MB JSON body cap for 3 MB base64 files

function vercelApiDevPlugin(): Plugin {
  return {
    name: 'vercel-api-dev-bridge',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || '').split('?')[0];
        if (!pathname.startsWith('/api')) {
          return next();
        }

        const sendJsonResponse = (statusCode: number, payload: unknown) => {
          res.statusCode = statusCode;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(payload));
        };

        const modulePath = LOCAL_DEV_API_ROUTES[pathname];
        if (!modulePath) {
          return sendJsonResponse(404, { error: 'API route not found.' });
        }

        try {
          let rawBody = '';
          let byteLength = 0;
          let tooLarge = false;

          await new Promise<void>((resolve, reject) => {
            req.on('data', (chunk: Buffer | string) => {
              const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
              byteLength += buf.length;
              if (byteLength > MAX_DEV_BODY_BYTES) {
                tooLarge = true;
                return;
              }
              rawBody += buf.toString('utf8');
            });
            req.on('end', () => resolve());
            req.on('error', (err) => reject(err));
          });

          if (tooLarge) {
            return sendJsonResponse(413, {
              error: 'File too large (max 3 MB). Please compress or upload a smaller file.',
              errorCode: 'file_too_large',
            });
          }

          let parsedBody: unknown = {};
          if (rawBody.trim().length > 0) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              return sendJsonResponse(400, {
                error: 'Invalid JSON request payload.',
                errorCode: 'invalid_json',
              });
            }
          }

          const vercelReq = Object.assign(req, { body: parsedBody });
          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(payload: unknown) {
              if (!res.headersSent) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
              }
              res.end(JSON.stringify(payload));
              return vercelRes;
            },
          });

          const mod = await server.ssrLoadModule(modulePath);
          const handler = mod?.default;
          if (typeof handler !== 'function') {
            return sendJsonResponse(500, { error: 'API handler is not exported as default.' });
          }

          await handler(vercelReq, vercelRes);
        } catch (err: any) {
          console.error(`Error in local dev API route ${pathname}:`, err);
          if (!res.headersSent) {
            sendJsonResponse(500, {
              error: err?.message || 'Internal server error.',
            });
          }
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      vercelApiDevPlugin(),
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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
