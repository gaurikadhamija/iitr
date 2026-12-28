import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { build } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.resolve(ROOT, '.standalone-build');
const OUT_HTML_PATH = path.resolve(ROOT, 'DriveEase-standalone.html');

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|svg|ico)$/i;

/**
 * Resolves static image imports under src/assets to lightweight relative URLs
 * ("./src/assets/...") so DriveEase-standalone.html stays compact (~1.9 MB)
 * while loading every illustration natively over file:// from the extracted ZIP.
 */
function relativeAssetsPlugin() {
  const referencedAssets = new Set();
  return {
    name: 'driveease-relative-assets',
    enforce: 'pre',
    load(id) {
      const cleanId = id.split('?')[0];
      if (!IMAGE_EXT_RE.test(cleanId)) return null;
      const absPath = path.resolve(cleanId);
      const srcAssetsDir = path.resolve(ROOT, 'src', 'assets');
      if (!absPath.startsWith(srcAssetsDir)) return null;
      const relFromRoot = path.relative(ROOT, absPath).split(path.sep).join('/');
      if (!fs.existsSync(absPath)) {
        throw new Error(`Referenced asset missing on disk: ${relFromRoot}`);
      }
      referencedAssets.add(relFromRoot);
      return `export default ${JSON.stringify(`./${relFromRoot}`)};`;
    },
    buildEnd() {
      this.meta.referencedAssets = referencedAssets;
    },
  };
}

async function buildStandalone() {
  console.log('Building file:// compatible DriveEase-standalone.html...');
  process.env.NODE_ENV = 'production';
  process.env.BABEL_ENV = 'production';

  fs.rmSync(OUT_DIR, { recursive: true, force: true });

  const assetsPlugin = relativeAssetsPlugin();

  await build({
    configFile: false,
    mode: 'production',
    root: ROOT,
    base: './',
    plugins: [assetsPlugin, react({ jsxRuntime: 'automatic' }), tailwindcss()],
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': ROOT,
      },
    },
    build: {
      outDir: OUT_DIR,
      emptyOutDir: true,
      assetsInlineLimit: 0,
      cssCodeSplit: false,
      minify: 'esbuild',
      lib: {
        entry: path.resolve(ROOT, 'src/main.tsx'),
        name: 'DriveEaseApp',
        formats: ['iife'],
        fileName: () => 'driveease.iife.js',
      },
      rollupOptions: {
        output: {
          assetFileNames: (assetInfo) => {
            if (assetInfo.names?.some((n) => n.endsWith('.css'))) {
              return 'driveease.css';
            }
            return 'standalone-assets/[name][extname]';
          },
        },
      },
    },
  });

  const jsPath = path.resolve(OUT_DIR, 'driveease.iife.js');
  const cssPath = path.resolve(OUT_DIR, 'driveease.css');

  if (!fs.existsSync(jsPath)) {
    throw new Error('Standalone JS bundle was not emitted.');
  }

  let jsCode = fs.readFileSync(jsPath, 'utf8');
  let cssCode = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';

  // Safely escape closing tags and HTML5-disallowed control characters
  // (e.g. Firebase's minified "\u0001", "\u0010", "\u0011" literals)
  // so inline HTML parsing (parse5 / browsers) never fails.
  const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
  jsCode = jsCode
    .replace(/<\/script/gi, '<\\/script')
    .replace(/<!--/g, '<\\!--')
    .replace(CONTROL_CHAR_RE, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
  cssCode = cssCode
    .replace(/<\/style/gi, '<\\/style')
    .replace(CONTROL_CHAR_RE, (ch) => `\\${ch.charCodeAt(0).toString(16)} `);

  // Verify no raw module syntax or invalid control chars remain
  if (jsCode.includes('import.meta')) {
    throw new Error('Standalone JS still contains import.meta which fails in classic <script> tags.');
  }

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DriveEase — Your driving licence journey, made simpler</title>
    <meta name="description" content="A warm, calm, citizen-first driving licence services experience designed to simplify discovering services, applying step by step, managing documents, and tracking your licence journey." />
    <meta property="og:title" content="DriveEase — Your driving licence journey, made simpler" />
    <meta property="og:description" content="Explore driving licence services, complete guided applications, organise documents, and follow your journey step by step." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..500&family=IBM+Plex+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,400..700;1,400..500&display=swap" rel="stylesheet" />
    <style>${cssCode}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>
      window.__DRIVEEASE_STANDALONE__ = true;
      window.addEventListener('error', function (e) {
        var root = document.getElementById('root');
        if (root && !root.hasChildNodes()) {
          root.innerHTML =
            '<div style="max-width:560px;margin:64px auto;padding:28px;border-radius:20px;background:#fcf9f3;border:1px solid #e8dcc3;font-family:system-ui,-apple-system,sans-serif;color:#3b2a20;">' +
            '<h1 style="margin:0 0 8px;font-size:22px;">DriveEase could not start</h1>' +
            '<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#6b5748;">A browser error prevented the standalone bundle from rendering. Try double-clicking <strong>START_DRIVEBEES.bat</strong> or running <code>npm run dev</code>.</p>' +
            '<pre style="margin:0;padding:12px;border-radius:12px;background:#f4ece0;font-size:12px;overflow:auto;">' +
            String(e.message || e.error || 'Unknown error').replace(/[<>]/g, '') +
            '</pre></div>';
        }
      });
    </script>
    <script>${jsCode}</script>
  </body>
</html>
`;

  fs.writeFileSync(OUT_HTML_PATH, html, 'utf8');
  fs.rmSync(OUT_DIR, { recursive: true, force: true });

  const sizeMb = (Buffer.byteLength(html, 'utf8') / (1024 * 1024)).toFixed(2);
  console.log(`Generated DriveEase-standalone.html (${sizeMb} MB) using relative ./src/assets/ paths.`);
  console.log('Root /index.html kept clean as the standard Vite entry point.');
}

buildStandalone().catch((err) => {
  console.error('Standalone build failed:', err);
  process.exit(1);
});
