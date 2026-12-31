// Bina demo interaktif satu fail (HTML, CSS, fon, gambar sebaris): demo-dist/index.html
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const font = (f, w) => `@import "@fontsource/${f}/latin-${w}.css";`;
const from = 'src/styles/globals.css', { css } = await postcss([tailwind()]).process(await readFile(from, 'utf8'), { from });
const style = await build({ stdin: { contents: [400, 600, 700, 800].map(w => font('manrope', w)).join('') + font('cormorant-garamond', 700) + css + await readFile('src/demo/demo.css', 'utf8'), loader: 'css', resolveDir: '.' }, bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl', '.woff': 'empty' } });
const js = await build({ entryPoints: ['src/demo/main.tsx'], bundle: true, minify: true, write: false, jsx: 'automatic', target: 'es2022', loader: { '.webp': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"' }, logOverride: { 'module-level-directive': 'silent' } });
const html = `<!DOCTYPE html>
<html lang="ms"><head><meta charset="utf-8"><title>Demo Tempahan Rest &amp; Relax Klang</title>
<meta name="claude:search" content="Demo interaktif laman web, sistem tempahan dan panel admin untuk Rest &amp; Relax Reflexsologi PSD, by Pak Su Den, cawangan Klang. Pelanggan memilih servis, terapis, tarikh dan masa; admin mengesahkan slot, menyemak jadual, bayaran, katalog dan harga. Dwibahasa BM dan EN, biru tua, emas dan gading. Semua tempahan adalah data rekaan.">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<style>${style.outputFiles[0].text.replaceAll('</style', '<\\/style')}</style></head>
<body><div id="app"><p style="padding:2rem">Memuatkan demo…</p></div><script type="module">${js.outputFiles[0].text.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')}</script></body></html>`;
await mkdir('demo-dist', { recursive: true }); await writeFile('demo-dist/index.html', html);
console.log(`demo-dist/index.html, ${Math.round(html.length / 1024)} KB`);
