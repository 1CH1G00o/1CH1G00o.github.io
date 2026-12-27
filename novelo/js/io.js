// Entrada e saída: CSV, XLSX, GraphML, arquivos .mtgx do Maltego, arquivo cifrado e relatório.
import { Grafo } from './grafo.js';
import { tipo, tipos, campos, reconhecer, deMaltego, paraMaltego, corTipo } from './tipos.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function baixar(nome, dados, mime = 'application/octet-stream') { const u = URL.createObjectURL(dados instanceof Blob ? dados : new Blob([dados], { type: mime })), a = document.createElement('a'); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
export const nomeArquivo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'grafo';

// ---------- CSV ----------
export function lerCsv(txt) {
  txt = txt.replace(/^\ufeff/, ''); const l1 = txt.split('\n', 1)[0], sep = [';', '\t', ',', '|'].map(s => [s, l1.split(s).length]).sort((a, b) => b[1] - a[1])[0][0]; const L = []; let c = '', l = [], q = false;
  for (let i = 0; i < txt.length; i++) { const x = txt[i]; if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { l.push(c); c = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && txt[i + 1] === '\n') i++; l.push(c); c = ''; if (l.some(v => v.trim())) L.push(l); l = []; } else c += x; }
  l.push(c); if (l.some(v => v.trim())) L.push(l); return L;
}
/** Aspas quando preciso e apóstrofo antes de =, +, - e @, para a planilha não executar o conteúdo como fórmula. */
export const campoCsv = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v) && !/^[+-]?[\d\s().,-]+$/.test(v)) v = "'" + v; return /[",;\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
export const csv = L => '\ufeff' + L.map(l => l.map(campoCsv).join(';')).join('\r\n');
export const tabelaEntidades = g => [['tipo', 'valor', 'entradas', 'saidas', 'marca', 'peso', 'notas', 'propriedades', 'fonte'], ...[...g.nos.values()].map(n => [tipo(n.tipo).nome, n.valor, g.entradas(n.id).length, g.saidas(n.id).length, n.marca || '', n.peso || '', n.notas, Object.entries(n.props).map(([k, v]) => k + '=' + v).join(' | '), n.fonte])];
export const tabelaElos = g => [['origem', 'tipo_origem', 'vinculo', 'destino', 'tipo_destino', 'fonte'], ...[...g.elos.values()].map(e => { const a = g.nos.get(e.de), b = g.nos.get(e.para); return [a.valor, tipo(a.tipo).nome, e.rotulo, b.valor, tipo(b.tipo).nome, e.fonte]; })];

/** cols: [{tipo, de?: índice da coluna-mãe, rotulo, prop?: índice da coluna dona}] | null. Cria nós e vínculos linha a linha. */
export function importarTabela(g, linhas, cols) {
  let nos = 0, elos = 0;
  g.fazer('importar tabela', () => linhas.forEach((l, li) => {
    const ids = cols.map((c, i) => { if (!c || c.prop != null) return null; const v = (l[i] || '').trim(); if (!v) return null; const r = c.tipo === 'auto' ? reconhecer(v) : { tipo: c.tipo, valor: v }; let n = g.achar(r.tipo, r.valor); if (!n) { n = g.novoNo({ ...r, fonte: 'tabela', x: i * 260, y: li * 46 }); nos++; } return n.id; });
    cols.forEach((c, i) => { if (!c) return; const v = (l[i] || '').trim(); if (c.prop != null) { const d = ids[c.prop]; if (d && v) { const n = g.nos.get(d); g.mudarNo(d, { props: { ...n.props, [c.nome]: v } }); } } else if (c.de != null && ids[c.de] && ids[i]) { const a = g.elos.size; g.ligar(ids[c.de], ids[i], { rotulo: c.rotulo || '', fonte: 'tabela' }); elos += g.elos.size - a; } });
  })); return { nos, elos };
}

// ---------- ZIP (para .xlsx e .mtgx) ----------
export async function abrirZip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf); let f = buf.byteLength - 22; while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--; if (f < 0) throw Error('Arquivo compactado inválido.');
  const r = new Map(); let p = v.getUint32(f + 16, true), total = 0;
  for (let i = 0, n = v.getUint16(f + 10, true); i < n; i++) { if (v.getUint32(p, true) !== 0x02014b50) throw Error('Arquivo compactado inválido.'); const met = v.getUint16(p + 10, true), tc = v.getUint32(p + 20, true), td = v.getUint32(p + 24, true), a = v.getUint16(p + 28, true), b = v.getUint16(p + 30, true), c = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), nome = new TextDecoder().decode(u.subarray(p + 46, p + 46 + a)); r.set(nome, { met, tc, td, o }); total += td; p += 46 + a + b + c; }
  if (total > 400e6) throw Error('Arquivo grande demais depois de descompactado.');
  return { nomes: [...r.keys()], async texto(n) { const e = r.get(n); if (!e) return null; const i = e.o + 30 + v.getUint16(e.o + 26, true) + v.getUint16(e.o + 28, true), d = u.subarray(i, i + e.tc); if (e.met === 0) return new TextDecoder().decode(d); if (e.met !== 8) throw Error('Compactação não suportada.'); return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); } };
}
const xml = s => { const d = new DOMParser().parseFromString(s, 'application/xml'); if (d.querySelector('parsererror')) throw Error('XML inválido dentro do arquivo.'); return d; };
const porNome = (n, nome) => [...n.getElementsByTagNameNS('*', nome)];
export async function lerXlsx(buf) {
  const z = await abrirZip(buf), ss = await z.texto('xl/sharedStrings.xml'), S = ss ? porNome(xml(ss), 'si').map(s => porNome(s, 't').map(t => t.textContent).join('')) : [], plan = z.nomes.filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0])[0]; if (!plan) throw Error('Não achei nenhuma planilha no arquivo.');
  return porNome(xml(await z.texto(plan)), 'row').map(r => { const l = []; for (const c of porNome(r, 'c')) { const k = [...(c.getAttribute('r') || '').replace(/\d/g, '')].reduce((s, x) => s * 26 + x.charCodeAt(0) - 64, 0) - 1, t = c.getAttribute('t'), v = porNome(c, 'v')[0]?.textContent ?? ''; l[k < 0 ? l.length : k] = t === 's' ? S[+v] ?? '' : t === 'inlineStr' ? porNome(c, 't').map(x => x.textContent).join('') : v; } return Array.from(l, x => x ?? ''); }).filter(l => l.some(x => x.trim()));
}

// ---------- GraphML ----------
export function graphml(g) {
  const k = [['tipo', 'node'], ['valor', 'node'], ['notas', 'node'], ['props', 'node'], ['x', 'node'], ['y', 'node'], ['marca', 'node'], ['rotulo', 'edge']];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n${k.map(([n, f]) => `<key id="${n}" for="${f}" attr.name="${n}" attr.type="${/^[xy]$/.test(n) ? 'double' : 'string'}"/>`).join('\n')}\n<graph id="${esc(g.nome)}" edgedefault="directed">\n${[...g.nos.values()].map(n => `<node id="${esc(n.id)}"><data key="tipo">${esc(n.tipo)}</data><data key="valor">${esc(n.valor)}</data><data key="notas">${esc(n.notas)}</data><data key="props">${esc(JSON.stringify(n.props))}</data><data key="x">${n.x || 0}</data><data key="y">${n.y || 0}</data><data key="marca">${n.marca}</data></node>`).join('\n')}\n${[...g.elos.values()].map(e => `<edge id="${esc(e.id)}" source="${esc(e.de)}" target="${esc(e.para)}"><data key="rotulo">${esc(e.rotulo)}</data></edge>`).join('\n')}\n</graph>\n</graphml>`;
}
const PRINCIPAL = ['fqdn', 'ipv4-address', 'ipv6-address', 'ipv4-range', 'as.number', 'email', 'phonenumber', 'person.fullname', 'alias', 'text', 'url', 'title', 'location.name', 'gps.coordinate', 'port.number', 'properties.hash', 'properties.organization'];
export function lerGraphml(txt, nome = 'Importado') {
  const d = xml(txt), g = new Grafo(nome), chaves = new Map(porNome(d, 'key').map(k => [k.getAttribute('id'), k.getAttribute('attr.name')])), ids = new Map(); let semTipo = 0;
  g.fazer('importar', () => {
    for (const n of porNome(d, 'node')) {
      const id = n.getAttribute('id'), mt = porNome(n, 'MaltegoEntity')[0]; let o = { props: {} };
      if (mt) { const P = porNome(mt, 'Property').map(p => [p.getAttribute('name'), porNome(p, 'Value')[0]?.textContent ?? '']), t = mt.getAttribute('type'), pr = porNome(mt, 'Properties')[0]?.getAttribute('value'), v = P.find(([k]) => k === pr) || PRINCIPAL.map(k => P.find(([x, y]) => x === k && y)).find(Boolean) || P.find(([, y]) => y); o = { tipo: deMaltego(t), valor: v?.[1] || '(sem valor)', props: Object.fromEntries(P.filter(([k, y]) => y && k !== v?.[0])), notas: porNome(mt, 'Notes')[0]?.textContent || '' }; if (o.tipo === 'frase' && t !== 'maltego.Phrase') { o.props.tipoOriginal = t; semTipo++; } const ps = porNome(n, 'Position')[0]; if (ps) { o.x = +ps.getAttribute('x'); o.y = +ps.getAttribute('y'); } }
      else { const D = {}; for (const x of porNome(n, 'data')) D[chaves.get(x.getAttribute('key')) || x.getAttribute('key')] = x.textContent; const v = D.valor ?? D.label ?? D.name ?? D.nome ?? id; o = { tipo: tipos.has(D.tipo) ? D.tipo : reconhecer(v).tipo, valor: v, notas: D.notas || '', marca: +D.marca || 0, props: {}, x: D.x ? +D.x : null, y: D.y ? +D.y : null }; try { o.props = JSON.parse(D.props || '{}'); } catch { /* props de outro programa */ } if (D.tipo === undefined) for (const [k, w] of Object.entries(D)) if (w && w !== v && w.length < 500) o.props[k] = w; }
      ids.set(id, g.novoNo({ ...o, fonte: 'importado' }).id);
    }
    for (const e of porNome(d, 'edge')) { let rot = ''; const ml = porNome(e, 'MaltegoLink')[0]; if (ml) { const p = porNome(ml, 'Property').find(p => /label/.test(p.getAttribute('name')) && porNome(p, 'Value')[0]?.textContent); rot = p ? porNome(p, 'Value')[0].textContent : ''; } else for (const x of porNome(e, 'data')) if (/rotulo|label/.test(chaves.get(x.getAttribute('key')) || '')) rot = x.textContent; g.ligar(ids.get(e.getAttribute('source')), ids.get(e.getAttribute('target')), { rotulo: rot, fonte: 'importado' }); }
  }); g.passado = []; return { g, semTipo };
}
export async function lerMtgx(buf, nome) { const z = await abrirZip(buf), a = z.nomes.filter(n => /^Graphs\/.*\.graphml$/i.test(n)); if (!a.length) throw Error('Não achei nenhum grafo dentro do arquivo .mtgx.'); const r = []; for (const n of a) r.push(lerGraphml(await z.texto(n), a.length > 1 ? `${nome} ${r.length + 1}` : nome)); return r; }

// ---------- arquivo cifrado (AES-GCM, chave derivada da senha com PBKDF2) ----------
const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); }, de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function chave(senha, sal, it) { if (!crypto.subtle) throw Error('O navegador só libera criptografia em https ou em 127.0.0.1.'); const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: it }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
export async function cifrar(obj, senha) { const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 600000; return JSON.stringify({ formato: 'novelo-cifrado', versao: 1, it, sal: b64(sal), iv: b64(iv), dados: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chave(senha, sal, it), new TextEncoder().encode(JSON.stringify(obj)))) }); }
export async function decifrar(o, senha) { const it = Math.min(5e6, Math.max(1e5, +o.it || 0)); let d; const k = await chave(senha, de64(o.sal), it); try { d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: de64(o.iv) }, k, de64(o.dados)); } catch { throw Error('Senha errada ou arquivo danificado.'); } return JSON.parse(new TextDecoder().decode(d)); }

// ---------- relatório ----------
export function relatorio(g, png) {
  const por = new Map(); for (const n of g.nos.values()) (por.get(n.tipo) || por.set(n.tipo, []).get(n.tipo)).push(n); const m = g.metrica('vinculos'), top = [...g.nos.values()].sort((a, b) => m.get(b.id) - m.get(a.id)).slice(0, 10), nomeP = (t, k) => campos(t).find(c => c.id === k)?.nome || k, det = [...g.nos.values()].filter(n => n.notas || n.marca || Object.keys(n.props).length).sort((a, b) => (b.marca ? 1 : 0) - (a.marca ? 1 : 0));
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>${esc(g.nome)}</title><style>body{font:15px/1.5 system-ui,sans-serif;color:#16211f;max-width:900px;margin:40px auto;padding:0 20px}h1{font-size:30px;margin:0}h2{font-size:19px;margin:36px 0 10px;border-bottom:2px solid #d8432b;padding-bottom:4px}h3{font-size:15px;margin:18px 0 4px}img{max-width:100%;border:1px solid #ccd3d0}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:5px 8px;border-bottom:1px solid #dde2e0;vertical-align:top;overflow-wrap:anywhere}small{color:#5b6b67}pre{white-space:pre-wrap;font:13px/1.45 ui-monospace,monospace;background:#f1f4f3;padding:10px}.q{display:inline-block;width:10px;height:10px;margin-right:6px}article{break-inside:avoid}@media print{body{margin:0}button{display:none}}</style><button onclick="print()">Imprimir ou salvar em PDF</button><h1>${esc(g.nome)}</h1><small>${new Date().toLocaleString('pt-BR')} · ${g.nos.size} entidades · ${g.elos.size} vínculos</small>${png ? `<h2>Grafo</h2><img alt="Grafo" src="${png}">` : ''}<h2>Mais conectadas</h2><table><tr><th>Entidade<th>Tipo<th>Vínculos</tr>${top.map(n => `<tr><td>${esc(n.valor)}<td>${esc(tipo(n.tipo).nome)}<td>${m.get(n.id)}</tr>`).join('')}</table><h2>Entidades por tipo</h2>${[...por].sort((a, b) => b[1].length - a[1].length).map(([t, l]) => `<h3><span class="q" style="background:${esc(corTipo(t))}"></span>${esc(tipo(t).nome)} (${l.length})</h3><p>${l.map(n => esc(n.valor)).join(' · ')}</p>`).join('')}<h2>Vínculos</h2><table><tr><th>De<th>Vínculo<th>Para</tr>${[...g.elos.values()].map(e => `<tr><td>${esc(g.nos.get(e.de).valor)}<td>${esc(e.rotulo)}<td>${esc(g.nos.get(e.para).valor)}</tr>`).join('')}</table><h2>Detalhes</h2>${det.map(n => `<article><h3>${esc(n.valor)} <small>${esc(tipo(n.tipo).nome)}</small></h3>${Object.keys(n.props).length ? `<table>${Object.entries(n.props).filter(([k]) => k !== 'miniatura').map(([k, v]) => `<tr><td width="180">${esc(nomeP(n.tipo, k))}<td>${esc(v)}</tr>`).join('')}</table>` : ''}${n.notas ? `<pre>${esc(n.notas)}</pre>` : ''}</article>`).join('') || '<p>Sem notas ou propriedades.</p>'}</html>`;
}
