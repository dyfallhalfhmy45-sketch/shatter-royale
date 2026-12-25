/* يبني ملف play.html واحداً يعمل وحده (بدون مجلدي css و js):  node build.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
let html = readFileSync('index.html', 'utf8');
html = html.replace(/<link rel="stylesheet" href="\.\/(.+?)">/g, (_, f) => `<style>\n${readFileSync(f, 'utf8')}\n</style>`);
html = html.replace(/<script src="\.\/(.+?)"><\/script>/g, (_, f) => `<script>\n${readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`);
writeFileSync('play.html', html);
