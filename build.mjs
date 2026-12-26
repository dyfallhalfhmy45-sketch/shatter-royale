/* يبني ملف play.html واحداً يعمل وحده (بدون مجلدي css و js):  node build.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
let html = readFileSync('index.html', 'utf8');
html = html.replace(/<link rel="stylesheet" href="\.\/(.+?)">/g, (_, f) => `<style>\n${readFileSync(f, 'utf8')}\n</style>`);
html = html.replace(/<script src="\.\/(.+?)"><\/script>/g, (_, f) => `<script>\n${readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`);
// الملف الواحد يعمل من file:// فنضمّن الأيقونات ونحذف الـ manifest
const uri = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`;
html = html.replace(/<link rel="manifest"[^>]*>\n?/, '')
  .replace('./icons/icon.svg', () => uri('icons/icon.svg', 'image/svg+xml'))
  .replace('./icons/apple-touch-icon.png', () => uri('icons/apple-touch-icon.png', 'image/png'));
writeFileSync('play.html', html);
