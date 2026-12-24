// 21/12/2026 · Fase 1 da leveza: publica a Torre compactada (sem comentários e sem espaços sobrando).
// O arquivo de trabalho no repositório continua legível; só o que vai para o ar fica menor.
// Nada é renomeado nem reescrito (sem "mangle" e sem "compress"): só tira comentário e espaço.
// Se algo der errado com um arquivo, ele vai para o ar como estava (a publicação nunca para por causa disto).
import {minify} from 'html-minifier-terser';
import fs from 'fs';
import path from 'path';
const raiz = process.argv[2] || 'site';
const achar = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? achar(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
for (const arq of achar(raiz)){
  const src = fs.readFileSync(arq, 'utf8');
  try {
    // 23/12/2026 (fase 3): as 4 capas do WhatsApp (og-...-capa) só servem para o robô criar os capa.jpg, o que ele já fez
    // antes deste passo. Nenhuma página lê esses textos, então eles não vão para o ar (355 KB a menos em cada página).
    const enxuto = src.replace(/<script type="text\/plain" id="og-[a-z]+-capa">[A-Za-z0-9+/=\s]*<\/script>\s*/g, '');
    const out = await minify(enxuto, {
      removeComments: true, collapseWhitespace: true, conservativeCollapse: true,
      minifyCSS: {level: 1},
      minifyJS: {mangle: false, compress: false, format: {comments: false}}
    });
    const ok = out.length > src.length * 0.5 && /<\/html>\s*$/i.test(out) && (!/name="torre-versao"/.test(src) || /name="?torre-versao"?/.test(out));
    if (!ok) throw new Error('resultado estranho, mantive o original');
    fs.writeFileSync(arq, out);
    console.log(`${arq}: ${(src.length / 1e6).toFixed(2)} MB -> ${(out.length / 1e6).toFixed(2)} MB`);
  } catch (e) { console.log(`::warning::${arq} foi publicado sem compactar: ${e.message}`); }
}
