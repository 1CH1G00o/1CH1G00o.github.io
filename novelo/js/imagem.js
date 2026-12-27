// Análise de imagens feita inteiramente no navegador: impressão digital visual, pontos de interesse
// (acha recortes, giros e edições), paleta de cores e metadados EXIF.
// As funções numéricas recebem {w,h,data RGBA} e rodam também fora do navegador, para os testes.

export function cinza({ w, h, data }) { const g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) { const a = data[i * 4 + 3] / 255; g[i] = (data[i * 4] * .299 + data[i * 4 + 1] * .587 + data[i * 4 + 2] * .114) * a + 255 * (1 - a); } return { w, h, g }; }
export function reduzir({ w, h, g }, W, H) { // média por área
  const r = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor(x * w / W), x1 = Math.min(w, Math.max(x0 + 1, Math.floor((x + 1) * w / W))), y0 = Math.floor(y * h / H), y1 = Math.min(h, Math.max(y0 + 1, Math.floor((y + 1) * h / H)));
    let s = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) s += g[j * w + i]; r[y * W + x] = s / ((x1 - x0) * (y1 - y0));
  }
  return { w: W, h: H, g: r };
}
const COS = Array.from({ length: 8 }, (_, u) => Float32Array.from({ length: 32 }, (_, x) => Math.cos((2 * x + 1) * (u + 0) * Math.PI / 64)));
/** pHash de 64 bits: resiste a redimensionamento, compressão e ajustes leves de cor. */
export function phash(gr) {
  const { g } = reduzir(gr, 32, 32), F = [];
  for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let s = 0; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) s += g[y * 32 + x] * COS[u][x] * COS[v][y]; F.push(s); }
  const med = F.slice(1).sort((a, b) => a - b)[31], r = [0, 0];
  F.forEach((f, i) => { if (i && f > med) r[i >> 5] |= 1 << (i & 31); });
  return r.map(n => (n >>> 0).toString(16).padStart(8, '0')).join('');
}
const pop = n => { n -= (n >>> 1) & 0x55555555; n = (n & 0x33333333) + ((n >>> 2) & 0x33333333); return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
export const distancia = (a, b) => pop(parseInt(a.slice(0, 8), 16) ^ parseInt(b.slice(0, 8), 16)) + pop(parseInt(a.slice(8), 16) ^ parseInt(b.slice(8), 16));

// ---------- pontos de interesse: cantos FAST em várias escalas + descritor binário orientado ----------
const ANEL = [[0, -3], [1, -3], [2, -2], [3, -1], [3, 0], [3, 1], [2, 2], [1, 3], [0, 3], [-1, 3], [-2, 2], [-3, 1], [-3, 0], [-3, -1], [-2, -2], [-1, -3]];
const PARES = (() => { let s = 7919; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }, g = () => Math.max(-12, Math.min(12, (r() + r() + r() - 1.5) * 13)); return Array.from({ length: 256 }, () => [g(), g(), g(), g()]); })();
function borrar({ w, h, g }) { const t = new Float32Array(g.length), r = new Float32Array(g.length), K = [1, 4, 6, 4, 1]; const c = (v, m) => v < 0 ? 0 : v >= m ? m - 1 : v;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -2; k < 3; k++) s += g[y * w + c(x + k, w)] * K[k + 2]; t[y * w + x] = s / 16; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -2; k < 3; k++) s += t[c(y + k, h) * w + x] * K[k + 2]; r[y * w + x] = s / 16; } return { w, h, g: r }; }
export function pontos(gr, max = 420) {
  const lado = Math.max(gr.w, gr.h), base = Math.min(1, 420 / lado), todos = [];
  for (let o = 0; o < 6; o++) {
    const e = base * Math.pow(.76, o), W = Math.round(gr.w * e), H = Math.round(gr.h * e); if (Math.min(W, H) < 40) break;
    const { g } = borrar(reduzir(gr, W, H)), nota = new Float32Array(W * H), B = 17, cand = [];
    for (let y = B; y < H - B; y++) for (let x = B; x < W - B; x++) {
      const p = g[y * W + x], lim = 9; let cl = 0, es = 0, mc = 0, me = 0;
      for (let k = 0; k < 25; k++) { const d = g[(y + ANEL[k & 15][1]) * W + x + ANEL[k & 15][0]] - p; if (d > lim) { cl++; es = 0; mc = Math.max(mc, cl); } else if (d < -lim) { es++; cl = 0; me = Math.max(me, es); } else cl = es = 0; }
      if (mc >= 9 || me >= 9) { let s = 0; for (const [a, b] of ANEL) s += Math.abs(g[(y + b) * W + x + a] - p); nota[y * W + x] = s; cand.push([x, y, s]); }
    }
    const cota = Math.ceil(max * Math.pow(.76, 2 * o) * .45) + 8, grade = new Map();
    for (const c of cand.filter(([x, y, s]) => { for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (nota[(y + b) * W + x + a] > s) return false; return true; }).sort((a, b) => b[2] - a[2])) {
      const k = (c[0] * 6 / W | 0) + ',' + (c[1] * 6 / H | 0), n = grade.get(k) || 0; if (n > cota / 12) continue; grade.set(k, n + 1);
      const [x, y] = c; let mx = 0, my = 0; for (let b = -8; b < 9; b++) for (let a = -8; a < 9; a++) if (a * a + b * b <= 64) { const v = g[(y + b) * W + x + a]; mx += a * v; my += b * v; }
      const an = Math.atan2(my, mx), co = Math.cos(an), se = Math.sin(an), d = new Int32Array(8), am = (px, py) => g[(y + Math.round(px * se + py * co)) * W + x + Math.round(px * co - py * se)];
      PARES.forEach(([a, b, q, r], i) => { if (am(a, b) < am(q, r)) d[i >> 5] |= 1 << (i & 31); });
      todos.push({ x: x / e, y: y / e, an, esc: 1 / e, d });
    }
  }
  return todos;
}
/** Compara dois conjuntos e valida a geometria: conta pontos coerentes com um mesmo giro, escala e deslocamento. */
export function casar(A, B) {
  const pares = [];
  for (const p of A) { let m1 = 999, m2 = 999, q = null; for (const o of B) { let d = 0; for (let i = 0; i < 8; i++) d += pop(p.d[i] ^ o.d[i]); if (d < m1) { if (q && Math.hypot(o.x - q.x, o.y - q.y) > 8) m2 = m1; m1 = d; q = o; } else if (d < m2 && Math.hypot(o.x - q.x, o.y - q.y) > 8) m2 = d; } if (q && m1 < 72 && m1 < .82 * m2) pares.push([p, q]); }
  let melhor = { n: 0, t: null };
  if (pares.length < 6) return { pares: pares.length, coerentes: 0, t: null };
  let s = 12345; const rnd = n => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s % n; };
  for (let k = 0; k < 500; k++) {
    const [p1, q1] = pares[rnd(pares.length)], [p2, q2] = pares[rnd(pares.length)], dx = p2.x - p1.x, dy = p2.y - p1.y, D = dx * dx + dy * dy; if (D < 400) continue;
    const ex = q2.x - q1.x, ey = q2.y - q1.y, a = (dx * ex + dy * ey) / D, b = (dx * ey - dy * ex) / D, esc = Math.hypot(a, b); if (esc < .1 || esc > 10) continue;
    const tx = q1.x - a * p1.x + b * p1.y, ty = q1.y - b * p1.x - a * p1.y, tol = 5 * Math.max(1, esc); const usados = new Set();
    for (const [p, q] of pares) if (Math.hypot(a * p.x - b * p.y + tx - q.x, b * p.x + a * p.y + ty - q.y) < tol * Math.max(1, p.esc / 2)) usados.add(Math.round(q.x / 4) + ',' + Math.round(q.y / 4));
    if (usados.size > melhor.n) melhor = { n: usados.size, t: { a, b, tx, ty } };
  }
  return { pares: pares.length, coerentes: melhor.n, t: melhor.t };
}
/** Assinatura guardada no acervo. "esp" é a versão espelhada, para achar imagens invertidas. */
export function assinar(img) {
  const g = cinza(img), e = { w: g.w, h: g.h, g: new Float32Array(g.g.length) };
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) e.g[y * g.w + x] = g.g[y * g.w + g.w - 1 - x];
  return { w: img.w, h: img.h, ph: phash(g), phEsp: phash(e), pts: pontos(g), ptsEsp: pontos(e), cores: paleta(img) };
}
/** Semelhança de 0 a 100 e como a imagem foi alterada. null = não é a mesma imagem. */
export function comparar(a, b) {
  const d = distancia(a.ph, b.ph), de = distancia(a.phEsp, b.ph);
  let m = casar(a.pts, b.pts), esp = false;
  if (m.coerentes < 12) { const k = casar(a.ptsEsp, b.pts); if (k.coerentes > m.coerentes) { m = k; esp = true; } }
  const porHash = Math.min(d, de); if (m.coerentes < 12 && porHash <= 6) esp = de < d;
  const base = Math.max(1, Math.min(a.pts.length, b.pts.length));
  if (m.coerentes < 12 && porHash > 6) return null;
  const nh = porHash <= 14 ? 100 - porHash * 4 : 0, np = m.coerentes >= 12 ? Math.min(99, 45 + 75 * m.coerentes / base) : 0;
  const nota = Math.round(Math.max(nh, np)), tr = [];
  if (esp) tr.push('espelhada');
  if (m.t) { const gr = Math.round(Math.atan2(m.t.b, m.t.a) * 180 / Math.PI), esc = Math.hypot(m.t.a, m.t.b); if (Math.abs(gr) > 3) tr.push(`girada ${gr}°`);
    const cobre = Math.min(1, b.w * b.h / (a.w * a.h * esc * esc)), sobra = a.w * a.h * esc * esc / (b.w * b.h); if (cobre < .85) tr.push('recortada'); else if (sobra < .85) tr.push('inserida em outra'); }
  if ((a.W || a.w) !== (b.W || b.w) || (a.H || a.h) !== (b.H || b.h)) tr.push('tamanho diferente');
  if (!tr.length && porHash > 2) tr.push('retocada');
  return { nota, transformacoes: tr, coerentes: m.coerentes, dist: porHash, t: m.t, esp };
}

// ---------- cores ----------
export const hex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function lab([r, g, b]) { const f = v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }, [R, G, B] = [f(r), f(g), f(b)], k = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116; const X = k((.4124 * R + .3576 * G + .1805 * B) / .95047), Y = k(.2126 * R + .7152 * G + .0722 * B), Z = k((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }
const dl = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export function paleta({ w, h, data }, n = 6) {
  const cx = new Map(), passo = Math.max(1, Math.floor(w * h / 20000)); let tot = 0;
  for (let i = 0; i < w * h; i += passo) { if (data[i * 4 + 3] < 128) continue; const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], k = (r >> 4) << 8 | (g >> 4) << 4 | b >> 4, c = cx.get(k) || [0, 0, 0, 0]; c[0] += r; c[1] += g; c[2] += b; c[3]++; cx.set(k, c); tot++; }
  const r = [];
  for (const c of [...cx.values()].sort((a, b) => b[3] - a[3])) { const v = [c[0] / c[3], c[1] / c[3], c[2] / c[3]], l = lab(v), p = r.find(o => dl(o.l, l) < 16); if (p) p.q += c[3]; else if (r.length < 24) r.push({ v, l, q: c[3] }); }
  return r.sort((a, b) => b.q - a.q).slice(0, n).map(o => ({ cor: hex(o.v), parte: o.q / (tot || 1) }));
}
/** O quanto uma paleta atende às cores pedidas (0 a 100). */
export function notaCor(cores, pedidas) { return Math.round(pedidas.reduce((s, p) => { const l = lab(rgb(p)); return s + Math.min(1, cores.reduce((m, c) => { const d = dl(lab(rgb(c.cor)), l); return m + (d < 32 ? (1 - d / 32) * Math.sqrt(c.parte) : 0); }, 0) * 1.5); }, 0) / pedidas.length * 100); }

// ---------- EXIF ----------
const TAGS = { 0x10f: 'fabricante', 0x110: 'modelo', 0x131: 'programa', 0x132: 'modificada', 0x13b: 'autor', 0x8298: 'direitos', 0x10e: 'descricao', 0x9003: 'tirada', 0x829a: 'exposicao', 0x829d: 'abertura', 0x8827: 'iso', 0xa434: 'lente', 0x920a: 'distanciaFocal' };
export function exif(buf) {
  const v = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength), r = {};
  try {
    if (v.getUint16(0) !== 0xffd8) return r;
    let p = 2; while (p < v.byteLength - 4) { const m = v.getUint16(p), t = v.getUint16(p + 2); if (m === 0xffe1 && v.getUint32(p + 4) === 0x45786966) { ler(p + 10); break; } if ((m & 0xff00) !== 0xff00 || m === 0xffda) break; p += 2 + t; }
  } catch { /* metadados truncados: devolve o que leu */ }
  return r;
  function ler(b) {
    const le = v.getUint16(b) === 0x4949, u16 = o => v.getUint16(o, le), u32 = o => v.getUint32(o, le), TAM = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8];
    const val = o => { const t = u16(o + 2), n = u32(o + 4), q = (TAM[t] || 1) * n > 4 ? b + u32(o + 8) : o + 8; if (n > 4096) return ''; if (t === 2) { let s = ''; for (let i = 0; i < n; i++) { const c = v.getUint8(q + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); } const l = []; for (let i = 0; i < n; i++) l.push(t === 3 ? u16(q + 2 * i) : t === 4 ? u32(q + 4 * i) : t === 5 ? u32(q + 8 * i) / (u32(q + 8 * i + 4) || 1) : t === 10 ? v.getInt32(q + 8 * i, le) / (v.getInt32(q + 8 * i + 4, le) || 1) : v.getUint8(q + i)); return n === 1 ? l[0] : l; };
    const gps = {};
    const ifd = (o, alvo) => { const n = u16(o); for (let i = 0; i < n; i++) { const e = o + 2 + 12 * i, t = u16(e); if (alvo) gps[t] = val(e); else if (t === 0x8769) ifd(b + u32(e + 8)); else if (t === 0x8825) ifd(b + u32(e + 8), true); else if (TAGS[t]) { const x = val(e); if (x !== '' && x != null) r[TAGS[t]] = typeof x === 'number' ? +x.toFixed(4) : String(x); } } };
    ifd(b + u32(b + 4));
    if (gps[2] && gps[4]) { const g = a => a[0] + a[1] / 60 + a[2] / 3600; r.lat = +(g(gps[2]) * (gps[1] === 'S' ? -1 : 1)).toFixed(6); r.lon = +(g(gps[4]) * (gps[3] === 'W' ? -1 : 1)).toFixed(6); }
  }
}

// ---------- parte que depende do navegador ----------
export async function abrir(blob, max = 900) {
  const bm = await createImageBitmap(blob); const e = Math.min(1, max / Math.max(bm.width, bm.height)), w = Math.max(1, Math.round(bm.width * e)), h = Math.max(1, Math.round(bm.height * e));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0, w, h);
  return { w, h, data: x.getImageData(0, 0, w, h).data, W: bm.width, H: bm.height, canvas: c };
}
export function miniatura(canvas, lado = 220) { const e = Math.min(1, lado / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas'); c.width = Math.max(1, canvas.width * e); c.height = Math.max(1, canvas.height * e); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8); }

/** Buscas externas: só abrem quando a pessoa clica, e enviam o endereço da imagem ao serviço escolhido. */
export const BUSCADORES = [
  ['TinEye', u => 'https://tineye.com/search?url=' + encodeURIComponent(u)],
  ['Google Lens', u => 'https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(u)],
  ['Yandex', u => 'https://yandex.com/images/search?rpt=imageview&url=' + encodeURIComponent(u)],
  ['Bing', u => 'https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:' + encodeURIComponent(u)],
];
