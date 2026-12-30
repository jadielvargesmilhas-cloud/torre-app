// 24/12/2026 · Fase 2 da leveza: carregar por partes.
// O arquivo de trabalho continua UM só e legível. Aqui, na hora de publicar, o código de Gestão, Proposta Viva,
// Mentoria, Prateleira e Vitrine sai da página principal e vai para site/partes/<parte>-<código>.json.
// Quem sai está em .github/partes.json (só funções que a abertura da Torre não usa). No lugar de cada função fica um
// "atalho" com o mesmo nome: na 1ª vez que alguém chama, ele busca a parte e roda a função original no mesmo lugar.
// Vale só para a Torre (site/index.html). As páginas dos clientes (v/, a/, p/ e proposta/) não são tocadas.
// Função nova que não está na lista fica na página principal (nada quebra). Se algo der errado aqui, a Torre vai inteira.
import {parse} from 'acorn';
import {minify} from 'terser';
import {createHash} from 'crypto';
import fs from 'fs';
import path from 'path';

const FUNC = /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/;
const chaveScript = (attrs, corpo) => (attrs.match(/\bid="([^"]+)"/) || [])[1] || '#' + createHash('sha1').update((corpo.match(/[A-Za-zÀ-ú][^\n═─*]{12,70}/) || [''])[0].trim()).digest('hex').slice(0, 6);

// lista o que PODE sair de um script: funções com nome no nível do script ou dentro de "(function(){ ... })()" que roda uma vez
export function candidatas(corpo){
  const ast = parse(corpo, {ecmaVersion: 'latest'}), l = [];
  const nomeDe = n => n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' && !n.computed ? (nomeDe(n.object) || '?') + '.' + n.property.name : null;
  const poe = (tipo, nome, f, trilha) => l.push({chave: trilha + nome, tipo, nome, f});
  const nivel = (corpoBloco, trilha) => { let iife = 0;
    const st = n => { if (!n) return;
      switch (n.type){
        case 'FunctionDeclaration': return poe('decl', n.id.name, n, trilha);
        case 'VariableDeclaration': n.declarations.forEach(d => { if (d.init && FUNC.test(d.init.type) && d.id.type === 'Identifier') poe('expr', d.id.name, d.init, trilha); }); return;
        case 'BlockStatement': return n.body.forEach(st);
        case 'IfStatement': st(n.consequent); st(n.alternate); return;
        case 'TryStatement': st(n.block); return;
        case 'ExpressionStatement': { let e = n.expression; if (e.type === 'UnaryExpression') e = e.argument;
          if (e.type === 'AssignmentExpression' && e.operator === '=' && FUNC.test(e.right.type)){ const nm = nomeDe(e.left); if (nm) poe('expr', nm, e.right, trilha); return; }
          if (e.type === 'CallExpression'){ let c = e.callee; if (c.type === 'MemberExpression' && c.property.name === 'call') c = c.object;
            if (FUNC.test(c.type) && c.body.type === 'BlockStatement' && !c.async) return nivel(c.body.body, trilha + 'i' + (iife++) + '>');
            // etapas: GC_FICHA.etapa('Nome', {depois(id){...}})
            const nm = nomeDe(e.callee); if (nm && /\.etapa$/.test(nm) && e.arguments[0]?.type === 'Literal' && e.arguments[1]?.type === 'ObjectExpression') e.arguments[1].properties.forEach(p => { if (p.type === 'Property' && !p.computed && p.key.type === 'Identifier' && p.kind === 'init' && p.value.type === 'FunctionExpression' && p.method) poe('metodo', nm + ':' + e.arguments[0].value + ':' + p.key.name, {...p.value, ini: p.start, fimNome: p.key.end, async: p.value.async}, trilha); });
          } return; }
      } };
    corpoBloco.forEach(st); };
  nivel(ast.body, '');
  // texto grande e fixo (modelos de página)
  ast.body.forEach(n => { if (n.type === 'VariableDeclaration' && n.kind === 'const' && n.declarations.length === 1 && n.declarations[0].init?.type === 'Literal' && typeof n.declarations[0].init.value === 'string' && n.end - n.start > 8000) l.push({chave: n.declarations[0].id.name, tipo: 'texto', nome: n.declarations[0].id.name, f: n, valor: n.declarations[0].init.value}); });
  const n = {}; l.forEach(x => n[x.chave] = (n[x.chave] || 0) + 1);
  return l.filter(x => n[x.chave] === 1 && !x.f.generator);
}
export function scriptsDe(html){
  const l = []; const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(html))) if (!/\b(type="(?!text\/javascript)|src=)/.test(m[1])) l.push({attrs: m[1], corpo: m[2], ini: m.index + m[0].indexOf('>') + 1, chave: chaveScript(m[1], m[2])});
  const n = {}; l.forEach(s => n[s.chave] = (n[s.chave] || 0) + 1); l.forEach(s => { if (n[s.chave] > 1) s.chave = null; });
  return l;
}

const CARGA = (arqs) => `<script id="partes-js">
/* CARREGAR POR PARTES (24/12/2026): o código das áreas chega quando a área é aberta. Montado pelo robô (.github/partes.mjs). */
var __q = {}, __p = (function(){
  const ARQ = ${JSON.stringify(arqs)}, BASE = new URL('partes/', document.baseURI).href, bruto = {}, pronto = {}, pre = window.__partesPre || {}, uso = window.__partesUso = [];
  for (const p of Object.keys(ARQ)) if (pre[ARQ[p]]) bruto[p] = pre[ARQ[p]];   /* a Torre guardada no aparelho já traz a parte da abertura (sw.js) */
  function buscar(p){
    let erro = '';
    for (let i = 0; i < 2; i++){ try { const x = new XMLHttpRequest(); x.open('GET', BASE + ARQ[p], false); x.send(); if (x.status === 200) return x.responseText; erro = 'resposta ' + x.status; } catch(e){ erro = e.message; } }
    try { avisar('Não consegui abrir esta parte da Torre. Confira a internet e toque de novo. Se continuar, atualize a página.', 'alerta', 6000); } catch(_){}
    throw new Error('Parte ' + p + ' não carregou: ' + erro);
  }
  function parte(p){ if (!pronto[p]){ uso.push(p + (bruto[p] ? '' : '*')); pronto[p] = JSON.parse(bruto[p] || buscar(p)); delete bruto[p]; } return pronto[p]; }
  /* depois que a Torre abriu, os arquivos das partes são baixados em silêncio (sem rodar nada): a 1ª abertura da área não espera
     e a Torre já aberta continua inteira mesmo sem internet ou se uma versão nova for publicada */
  window.addEventListener('load', () => setTimeout(async () => { for (const p of Object.keys(ARQ)) if (!pronto[p]) try { const r = await fetch(BASE + ARQ[p]); if (r.ok) { const t = await r.text(); if (!pronto[p]) bruto[p] = t; } } catch(_){} }, 2500));
  return (p, k) => parte(p)[k];
})();
</script>`;

export async function separar(html, lista, {compactar = true} = {}){
  const partes = {}, trocas = []; let id = 0, achou = 0; const faltou = [];
  const enxugar = async t => { if (!compactar) return t; const r = await minify(t, {mangle: false, compress: false, format: {comments: false}}); return r.code.replace(/;\s*$/, ''); };
  const scripts = scriptsDe(html);
  for (const [chave, porParte] of Object.entries(lista)){
    const s = scripts.find(x => x.chave === chave); if (!s){ faltou.push(chave); continue; }
    const c = new Map(candidatas(s.corpo).map(x => [x.chave, x]));
    for (const [p, nomes] of Object.entries(porParte)) for (const nm of nomes){
      const x = c.get(nm); if (!x){ faltou.push(chave + ' ' + nm); continue; }
      const f = x.f, k = (id++).toString(36), ref = `eval(__p('${p}','${k}'))`; let texto, novo, ini = f.start, fim = f.end;
      if (x.tipo === 'texto'){ (partes[p] = partes[p] || {})[k] = x.valor; novo = `Object.defineProperty(window, '${x.nome}', {configurable:true, get(){ return __p('${p}','${k}'); }});`; }
      else {
        // texto original dos parâmetros e do corpo; sem nome, para o nome de dentro continuar apontando para fora
        const orig = s.corpo.slice(f.start, f.end), chama = `(__q['${k}']||(__q['${k}']=${ref}))`;
        if (f.type === 'ArrowFunctionExpression'){ texto = '(' + orig + ')'; novo = `(...a)=>${chama}(...a)`; }
        else {
          const par = s.corpo.indexOf('(', x.tipo === 'metodo' ? f.fimNome : f.id ? f.id.end : f.start);
          if (f.type === 'FunctionExpression' && f.id && x.tipo !== 'metodo') { faltou.push(chave + ' ' + nm + ' (expressão com nome)'); continue; }
          texto = '(' + (f.async ? 'async ' : '') + 'function' + s.corpo.slice(par, f.end) + ')';
          const miolo = `(){return ${chama}.apply(this,arguments)}`;
          if (x.tipo === 'metodo'){ ini = f.ini; novo = x.nome.split(':').pop() + miolo; } else novo = 'function' + (x.tipo === 'decl' ? ' ' + x.nome : '') + miolo;
        }
        (partes[p] = partes[p] || {})[k] = await enxugar(texto);
      }
      trocas.push([s.ini + ini, s.ini + fim, novo]); achou++;
    }
  }
  if (!achou) throw new Error('nenhuma função da lista foi achada');
  trocas.sort((a, b) => a[0] - b[0]); let out = '', pos = 0;
  for (const [i, f, n] of trocas){ if (i < pos) throw new Error('trechos sobrepostos'); out += html.slice(pos, i) + n; pos = f; }
  out += html.slice(pos);
  const arquivos = {}, arqs = {};
  for (const p of Object.keys(partes)){ const t = JSON.stringify(partes[p]); arqs[p] = p + '-' + createHash('sha1').update(t).digest('hex').slice(0, 10) + '.json'; arquivos[arqs[p]] = t; }
  const onde = out.search(/<script\b/); out = out.slice(0, onde) + CARGA(arqs) + out.slice(onde);
  for (const s of scriptsDe(out)) parse(s.corpo, {ecmaVersion: 'latest'});   // tudo tem de continuar legível para o navegador
  for (const p of Object.values(partes)) for (const [k, t] of Object.entries(p)) if (/^\((async )?function|^\(/.test(t)) parse(t, {ecmaVersion: 'latest'});
  return {html: out, arquivos, achou, faltou};
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))){
  const [,, raiz = 'site', arqLista = '.github/partes.json', modo] = process.argv;
  try {
    const alvo = path.join(raiz, 'index.html'), html = fs.readFileSync(alvo, 'utf8');
    const r = await separar(html, JSON.parse(fs.readFileSync(arqLista, 'utf8')), {compactar: modo !== 'legivel'});
    fs.mkdirSync(path.join(raiz, 'partes'), {recursive: true});
    for (const [n, t] of Object.entries(r.arquivos)){ fs.writeFileSync(path.join(raiz, 'partes', n), t); console.log(`partes/${n}: ${(t.length / 1e3).toFixed(0)} KB`); }
    fs.writeFileSync(alvo, r.html);
    console.log(`${r.achou} funções separadas; página principal ${(html.length / 1e6).toFixed(2)} MB -> ${(r.html.length / 1e6).toFixed(2)} MB`);
    if (r.faltou.length) console.log(`::warning::${r.faltou.length} itens da lista não foram achados e ficaram na página principal: ${r.faltou.slice(0, 12).join(' | ')}`);
  } catch(e){ console.log(`::warning::A Torre vai inteira, sem partes: ${e.message}`); }
}
