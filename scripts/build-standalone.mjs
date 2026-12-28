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
const STANDALONE_DIR = path.resolve(ROOT, 'standalone');
const ASSETS_OUT = path.resolve(STANDALONE_DIR, 'standalone-assets');

async function buildStandalone() {
  console.log('Building standalone file:// compatible DriveEase bundle...');
  process.env.NODE_ENV = 'production';
  process.env.BABEL_ENV = 'production';

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.rmSync(STANDALONE_DIR, { recursive: true, force: true });
  fs.mkdirSync(STANDALONE_DIR, { recursive: true });

  await build({
    configFile: false,
    mode: 'production',
    root: ROOT,
    base: './',
    plugins: [react({ jsxRuntime: 'automatic' }), tailwindcss()],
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
  const builtAssetsDir = path.resolve(OUT_DIR, 'standalone-assets');

  if (!fs.existsSync(jsPath)) {
    throw new Error('Standalone JS bundle was not emitted.');
  }

  let jsCode = fs.readFileSync(jsPath, 'utf8');
  let cssCode = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';

  // Copy emitted image assets into standalone/standalone-assets/ only if any were emitted un-inlined
  if (fs.existsSync(builtAssetsDir)) {
    const files = fs.readdirSync(builtAssetsDir);
    if (files.length > 0) {
      fs.cpSync(builtAssetsDir, ASSETS_OUT, { recursive: true, force: true });
    }
  }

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
    <script>${jsCode}</script>
  </body>
</html>
`;

  const outHtmlPath = path.resolve(STANDALONE_DIR, 'DriveEase-standalone.html');
  fs.writeFileSync(outHtmlPath, html, 'utf8');
  fs.rmSync(OUT_DIR, { recursive: true, force: true });

  const sizeMb = (Buffer.byteLength(html, 'utf8') / (1024 * 1024)).toFixed(2);
  const assetsList = fs.existsSync(ASSETS_OUT) ? fs.readdirSync(ASSETS_OUT) : [];
  console.log(`Generated standalone/DriveEase-standalone.html (${sizeMb} MB) with ${assetsList.length} external assets.`);
  console.log('Root /index.html was kept clean as the standard Vite entry point.');
}

buildStandalone().catch((err) => {
  console.error('Standalone build failed:', err);
  process.exit(1);
});
