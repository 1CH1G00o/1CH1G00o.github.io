// Tela do grafo em canvas: desenho, zoom, seleção, arrasto, criação de vínculos e minimapa.
import { ICONES } from './icones.js';
import { tipo, corTipo } from './tipos.js';

const caminhos = new Map();
export const icone2d = n => caminhos.get(n) || caminhos.set(n, new Path2D(ICONES[n] || ICONES.tag)).get(n);
export const MARCAS = ['', '#d8432b', '#d99a1c', '#3b8f4e', '#2b7fc4', '#8a4fc0'];
const CORES_COM = ['#1f6f8b', '#b4472e', '#3f7a3a', '#8a3f7d', '#7a5a14', '#4a55a8', '#a3203f', '#2f7d6b', '#5a5f78'];
const H = 34;

export class Tela {
  constructor(canvas, eventos) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.ev = eventos;
    this.g = null; this.sel = new Set(); this.selElo = new Set();
    this.v = { x: 0, y: 0, k: 1 }; this.pos = new Map(); this.tam = 'fixo'; this.cor = 'tipo'; this.forma = 'etiquetas'; this.ferramenta = 'selecionar';
    this.larg = new Map(); this.minis = new Map(); this.destaque = null; this.presencas = new Map();
    new ResizeObserver(() => this.medir()).observe(canvas.parentElement);
    this.medir(); this._eventos(); this.tema();
  }
  tema() { const s = getComputedStyle(document.documentElement), v = n => s.getPropertyValue(n).trim(); this.t = { fundo: v('--tela'), trama: v('--trama'), papel: v('--papel'), tinta: v('--tinta'), suave: v('--suave'), linha: v('--linha-elo'), fio: v('--fio') }; this.pedir(); }
  medir() { const r = this.c.parentElement.getBoundingClientRect(), d = devicePixelRatio || 1; this.W = r.width; this.A = r.height; this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d); this.c.style.width = r.width + 'px'; this.c.style.height = r.height + 'px'; this.d = d; this.pedir(); }
  mostrar(g, vista) { this.g = g; this.sel.clear(); this.selElo.clear(); this.pos.clear(); this.visao(); for (const n of this.vis.nos.values()) this.pos.set(n.id, { x: n.x || 0, y: n.y || 0 }); if (vista) this.v = { ...vista }; else this.enquadrar(false); this.pedir(); }
  visao() { this.vis = this.g.visao(); return this.vis; }

  // ---------- medidas ----------
  dim(n) {
    const f = this.fator(n);
    if (this.forma === 'bolhas') { const r = 13 * f; return { w: 2 * r, h: 2 * r, f, r }; }
    const k = n.valor + (n.membros ? tipo(n.tipo).nome : ''); let w = this.larg.get(k);
    if (w === undefined) { this.x.font = '500 12.5px Archivo, system-ui, sans-serif'; w = Math.ceil(this.x.measureText(this.rotulo(n)).width) + 52; this.larg.set(k, w); }
    return { w: w * f, h: H * f, f };
  }
  rotulo(n) { const s = n.membros ? `${n.membros.length} × ${tipo(n.tipo).nome}` : n.valor.replace(/^https?:\/\//, ''); return s.length > 32 ? s.slice(0, 19) + '…' + s.slice(-11) : s || '(vazio)'; }
  fator(n) {
    if (this.tam === 'fixo') return n.membros && this.forma === 'bolhas' ? 1.5 : 1;
    const m = this.g.metrica(this.tam); if (this._mm?.m !== m) this._mm = { m, max: Math.max(1e-9, ...m.values()) };
    const v = n.membros ? n.membros.reduce((s, i) => Math.max(s, m.get(i) || 0), 0) : m.get(n.id) || 0;
    return 1 + Math.sqrt(Math.max(0, v) / this._mm.max) * (this.forma === 'bolhas' ? 3.4 : 1.1);
  }
  corDe(n) { if (this.cor === 'comunidade') { const c = this.g.metrica('comunidade').get(n.membros?.[0] || n.id) ?? 0; return CORES_COM[c % CORES_COM.length]; } if (this.cor === 'marca') return MARCAS[n.marca] || '#8b9593'; return corTipo(n.tipo); }
  itensLayout(ids) { this.visao(); return [...this.vis.nos.values()].filter(n => !ids || ids.has(n.id)).map(n => { const d = this.dim(n); return { id: n.id, tipo: n.tipo, x: n.x || 0, y: n.y || 0, w: d.w, h: d.h + (this.forma === 'bolhas' ? 20 : 0) }; }); }

  // ---------- câmera ----------
  mundo(px, py) { return { x: (px - this.W / 2) / this.v.k + this.v.x, y: (py - this.A / 2) / this.v.k + this.v.y }; }
  limites(ids) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; this.visao(); for (const n of this.vis.nos.values()) { if (ids && !ids.has(n.id)) continue; const s = this.dim(n); const x = n.x || 0, y = n.y || 0; a = Math.min(a, x - s.w / 2); b = Math.min(b, y - s.h / 2); c = Math.max(c, x + s.w / 2); d = Math.max(d, y + s.h / 2); } return a > c ? null : { x: a, y: b, w: c - a, h: d - b }; }
  enquadrar(anima = true, ids) { const l = this.limites(ids); if (!l) { this.v = { x: 0, y: 0, k: 1 }; return this.pedir(); } this.irPara({ x: l.x + l.w / 2, y: l.y + l.h / 2, k: Math.min(1.25, Math.max(.04, Math.min((this.W - 60) / l.w, (this.A - 90) / l.h))) }, anima); }
  irPara(v, anima = true) { if (anima && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.alvo = v; else { this.v = v; this.alvo = null; } this.pedir(); }
  zoom(f, px = this.W / 2, py = this.A / 2) { this.alvo = null; const a = this.mundo(px, py); this.v.k = Math.min(4, Math.max(.03, this.v.k * f)); const b = this.mundo(px, py); this.v.x += a.x - b.x; this.v.y += a.y - b.y; this.pedir(); }

  // ---------- desenho ----------
  pedir() { if (!this._r) this._r = requestAnimationFrame(() => { this._r = 0; this.desenhar(); }); }
  desenhar() {
    if (!this.g) return; this.visao(); let mexe = false; const liso = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (this.alvo) { const a = this.alvo, v = this.v; v.x += (a.x - v.x) * .22; v.y += (a.y - v.y) * .22; v.k += (a.k - v.k) * .22; if (Math.abs(a.x - v.x) * v.k < .4 && Math.abs(a.y - v.y) * v.k < .4 && Math.abs(a.k - v.k) < .002) { this.v = { ...a }; this.alvo = null; } else mexe = true; }
    for (const n of this.vis.nos.values()) { const p = this.pos.get(n.id), x = n.x || 0, y = n.y || 0; if (!p) { this.pos.set(n.id, { x, y }); continue; } if (this.arr?.pos?.has(n.id)) continue; if (p.x !== x || p.y !== y) { if (liso || Math.abs(p.x - x) + Math.abs(p.y - y) < .5) { p.x = x; p.y = y; } else { p.x += (x - p.x) * .2; p.y += (y - p.y) * .2; mexe = true; } } }
    if (this.pos.size > this.vis.nos.size) for (const id of this.pos.keys()) if (!this.vis.nos.has(id)) this.pos.delete(id);
    const x = this.x, { k } = this.v; x.setTransform(this.d, 0, 0, this.d, 0, 0); x.fillStyle = this.t.fundo; x.fillRect(0, 0, this.W, this.A);
    this._trama(x);
    x.setTransform(this.d * k, 0, 0, this.d * k, this.d * (this.W / 2 - this.v.x * k), this.d * (this.A / 2 - this.v.y * k));
    const a = this.mundo(0, 0), b = this.mundo(this.W, this.A); this._cena(x, { x0: a.x, y0: a.y, x1: b.x, y1: b.y }, k);
    if (this.arr?.modo === 'laco') { const { a: p, b: q } = this.arr; x.fillStyle = this.t.fio + '18'; x.strokeStyle = this.t.fio; x.lineWidth = 1 / k; x.setLineDash([5 / k, 4 / k]); x.beginPath(); x.rect(p.x, p.y, q.x - p.x, q.y - p.y); x.fill(); x.stroke(); x.setLineDash([]); }
    if (this.arr?.modo === 'ligar') { const p = this.pos.get(this.arr.id); x.strokeStyle = this.t.fio; x.lineWidth = 2 / k; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(this.arr.b.x, this.arr.b.y); x.stroke(); }
    this.ev.depois?.(); if (mexe) this.pedir();
  }
  _trama(x) { // trama de tecido bem leve
    const p = 28 * Math.max(.5, Math.min(2, this.v.k)); if (this.v.k < .18) return; const ox = ((this.W / 2 - this.v.x * this.v.k) % p + p) % p, oy = ((this.A / 2 - this.v.y * this.v.k) % p + p) % p; x.strokeStyle = this.t.trama; x.lineWidth = 1; x.beginPath();
    for (let j = oy - p, r = 0; j < this.A + p; j += p, r++) for (let i = ox - p; i < this.W + p; i += p) { x.moveTo(i - 2.5, j + .5); x.lineTo(i + 2.5, j + .5); }
    x.stroke();
  }
  _cena(x, q, k) {
    const par = new Map(); const { nos, elos } = this.vis, foco = this.destaque;
    for (const e of elos.values()) {
      const a = this.pos.get(e.de), b = this.pos.get(e.para); if (!a || !b) continue;
      const pk = e.de < e.para ? e.de + e.para : e.para + e.de, i = par.get(pk) || 0; par.set(pk, i + 1);
      if (Math.max(a.x, b.x) < q.x0 - 60 || Math.min(a.x, b.x) > q.x1 + 60 || Math.max(a.y, b.y) < q.y0 - 60 || Math.min(a.y, b.y) > q.y1 + 60) continue;
      const g = this._geo(e, a, b, i), s = this.selElo.has(e.id) || e.membros?.some(m => this.selElo.has(m)), viz = this.sel.has(e.de) || this.sel.has(e.para);
      x.globalAlpha = foco && !(foco.has(e.de) && foco.has(e.para)) ? .12 : 1;
      x.strokeStyle = s ? this.t.fio : e.cor || (viz ? this.t.suave : this.t.linha); x.lineWidth = Math.max((s ? 1.4 : 0) + (e.largura || 1) * 1.3 + (e.membros ? 1 : 0), .7 / k);
      x.setLineDash(e.traco === 'tracejado' ? [8, 6] : e.traco === 'pontilhado' ? [2, 5] : []); x.beginPath(); x.moveTo(a.x, a.y); x.quadraticCurveTo(g.cx, g.cy, g.fx, g.fy); x.stroke(); x.setLineDash([]);
      if (k > .28) { const an = Math.atan2(g.fy - g.cy, g.fx - g.cx), t = 7 + (e.largura || 1); x.fillStyle = x.strokeStyle; x.beginPath(); x.moveTo(g.fx, g.fy); x.lineTo(g.fx - t * Math.cos(an - .42), g.fy - t * Math.sin(an - .42)); x.lineTo(g.fx - t * Math.cos(an + .42), g.fy - t * Math.sin(an + .42)); x.fill(); }
      if (e.rotulo && k > .62) { const mx = (a.x + 2 * g.cx + g.fx) / 4, my = (a.y + 2 * g.cy + g.fy) / 4; x.font = '500 10px Archivo, system-ui, sans-serif'; const r = e.rotulo.length > 30 ? e.rotulo.slice(0, 29) + '…' : e.rotulo, w = x.measureText(r).width; x.fillStyle = this.t.fundo; x.fillRect(mx - w / 2 - 3, my - 7, w + 6, 14); x.fillStyle = s ? this.t.fio : this.t.suave; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r, mx, my + .5); }
    }
    for (const n of nos.values()) { const p = this.pos.get(n.id), d = this.dim(n); if (p.x + d.w / 2 < q.x0 - 10 || p.x - d.w / 2 > q.x1 + 10 || p.y + d.h / 2 < q.y0 - 24 || p.y - d.h / 2 > q.y1 + 10) continue; x.globalAlpha = foco && !foco.has(n.id) ? .18 : 1; this._no(x, n, p, d, k); }
    x.globalAlpha = 1;
  }
  selecionado(n) { return n.membros ? n.membros.some(i => this.sel.has(i)) : this.sel.has(n.id); }
  _mini(n) { const a = n.anexos?.find(a => a.tipo?.startsWith('image/')) , src = a?.mini || a?.dados || n.props?.miniatura; if (!src || !/^data:image\//.test(src)) return null; let i = this.minis.get(src); if (!i) { i = new Image(); i.onload = () => this.pedir(); i.src = src; this.minis.set(src, i); } return i.complete && i.naturalWidth ? i : null; }
  _no(x, n, p, d, k) {
    const cor = this.corDe(n), s = this.selecionado(n), f = d.f;
    if (this.forma === 'bolhas') {
      x.fillStyle = cor; x.beginPath(); x.arc(p.x, p.y, d.r, 0, 7); x.fill(); if (s) { x.strokeStyle = this.t.fio; x.lineWidth = 3; x.beginPath(); x.arc(p.x, p.y, d.r + 4, 0, 7); x.stroke(); }
      if (d.r * k > 9) this._ic(x, tipo(n.tipo).icone, p.x, p.y, d.r * 1.05, '#fff');
      if (k > .5 || d.r * k > 24) { x.font = `500 ${11}px Archivo, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillStyle = this.t.tinta; x.fillText(this.rotulo(n), p.x, p.y + d.r + 5); } return;
    }
    const X = p.x - d.w / 2, Y = p.y - d.h / 2, r = 6 * f, corte = 9 * f;
    if (k < .22) { x.fillStyle = cor; x.fillRect(X, Y, d.w, d.h); if (s) { x.strokeStyle = this.t.fio; x.lineWidth = 3 / k; x.strokeRect(X, Y, d.w, d.h); } return; }
    const forma = (o = 0) => { const a = X + o, b = Y - o, w = d.w, h = d.h; x.beginPath(); x.moveTo(a + corte, b); x.lineTo(a + w - r, b); x.arcTo(a + w, b, a + w, b + r, r); x.lineTo(a + w, b + h - r); x.arcTo(a + w, b + h, a + w - r, b + h, r); x.lineTo(a + corte, b + h); x.lineTo(a, b + h - corte); x.lineTo(a, b + corte); x.closePath(); };
    if (n.membros) for (const o of [7, 3.5]) { forma(o); x.fillStyle = this.t.papel; x.fill(); x.strokeStyle = cor; x.lineWidth = 1; x.stroke(); }
    forma(); x.fillStyle = this.t.papel; x.fill(); x.save(); x.clip(); x.fillStyle = cor; x.fillRect(X, Y, 32 * f, d.h);
    const mi = this._mini(n); if (mi) { const e = Math.max(32 * f / mi.naturalWidth, d.h / mi.naturalHeight), w = mi.naturalWidth * e, h = mi.naturalHeight * e; x.beginPath(); x.rect(X, Y, 32 * f, d.h); x.clip(); x.drawImage(mi, X + 16 * f - w / 2, p.y - h / 2, w, h); }
    x.restore(); if (!mi) this._ic(x, tipo(n.tipo).icone, X + 17 * f, p.y, 17 * f, '#fff');
    forma(); x.strokeStyle = s ? this.t.fio : cor; x.lineWidth = s ? 2.6 : 1; x.stroke();
    x.font = `500 ${12.5 * f}px Archivo, system-ui, sans-serif`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = this.t.tinta; x.fillText(this.rotulo(n), X + 40 * f, p.y + .5);
    if (n.marca) { x.fillStyle = MARCAS[n.marca]; x.beginPath(); x.moveTo(X + d.w - 17, Y - 3); x.lineTo(X + d.w - 7, Y - 3); x.lineTo(X + d.w - 7, Y + 11); x.lineTo(X + d.w - 12, Y + 7); x.lineTo(X + d.w - 17, Y + 11); x.fill(); }
    if (n.notas || n.anexos?.length) { x.fillStyle = this.t.suave; x.beginPath(); x.arc(X + d.w - 7, Y + d.h - 7, 2.6, 0, 7); x.fill(); }
    if (this.sobre === n.id && !n.membros && this.ferramenta === 'selecionar') { x.fillStyle = this.t.fio; x.beginPath(); x.arc(X + d.w + 1, p.y, 5.5, 0, 7); x.fill(); x.strokeStyle = this.t.papel; x.lineWidth = 2; x.stroke(); }
    for (const pr of this.presencas.values()) if (pr.sel?.includes(n.id)) { forma(); x.strokeStyle = pr.cor; x.lineWidth = 2; x.setLineDash([4, 3]); x.stroke(); x.setLineDash([]); }
  }
  _ic(x, nome, cx, cy, s, cor) { x.save(); x.translate(cx - s / 2, cy - s / 2); x.scale(s / 24, s / 24); x.strokeStyle = cor; x.lineWidth = 2; x.lineCap = x.lineJoin = 'round'; x.stroke(icone2d(nome)); x.restore(); }
  _geo(e, a, b, i) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, lado = (i % 2 ? -1 : 1) * (e.de < e.para ? 1 : -1), c = Math.min(26, L * .07) * lado + lado * Math.ceil(i / 2) * 26, cx = (a.x + b.x) / 2 - dy / L * c, cy = (a.y + b.y) / 2 + dx / L * c;
    const n = this.vis.nos.get(e.para), d = this.dim(n), vx = cx - b.x, vy = cy - b.y, m = this.forma === 'bolhas' ? (d.r + 2) / (Math.hypot(vx, vy) || 1) : Math.min((d.w / 2 + 2) / (Math.abs(vx) || .01), (d.h / 2 + 2) / (Math.abs(vy) || .01), .95);
    return { cx, cy, fx: b.x + vx * m, fy: b.y + vy * m };
  }
  /** Desenha tudo num canvas novo, para exportar. */
  imagem(escala = 2, fundo = true) {
    const l = this.limites(); if (!l) return null; const M = 40, e = Math.min(escala, 12000 / (l.w + 2 * M), 12000 / (l.h + 2 * M)), c = document.createElement('canvas'); c.width = (l.w + 2 * M) * e; c.height = (l.h + 2 * M) * e; const x = c.getContext('2d');
    if (fundo) { x.fillStyle = this.t.fundo; x.fillRect(0, 0, c.width, c.height); } x.setTransform(e, 0, 0, e, (M - l.x) * e, (M - l.y) * e);
    const s = this.sel, se = this.selElo, d = this.destaque, h = this.sobre, pos = this.pos; this.sel = new Set(); this.selElo = new Set(); this.destaque = null; this.sobre = null; this.pos = new Map([...this.vis.nos.values()].map(n => [n.id, { x: n.x || 0, y: n.y || 0 }]));
    this._cena(x, { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }, 1); this.sel = s; this.selElo = se; this.destaque = d; this.sobre = h; this.pos = pos; return c;
  }
  minimapa(c) {
    const d = devicePixelRatio || 1, W = c.clientWidth, A = c.clientHeight; if (!W) return; if (c.width !== W * d) { c.width = W * d; c.height = A * d; } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, A);
    const l = this.limites(); if (!l) { this._mm2 = null; return; } const k = Math.min((W - 12) / l.w, (A - 12) / l.h, .3), ox = W / 2 - (l.x + l.w / 2) * k, oy = A / 2 - (l.y + l.h / 2) * k; this._mm2 = { k, ox, oy };
    for (const n of this.vis.nos.values()) { const p = this.pos.get(n.id) || n, s = this.dim(n); x.fillStyle = this.selecionado(n) ? this.t.fio : this.corDe(n); x.fillRect(p.x * k + ox - Math.max(1.5, s.w * k / 2), p.y * k + oy - Math.max(1, s.h * k / 2), Math.max(3, s.w * k), Math.max(2, s.h * k)); }
    const a = this.mundo(0, 0), b = this.mundo(this.W, this.A); x.strokeStyle = this.t.fio; x.lineWidth = 1.5; x.strokeRect(a.x * k + ox, a.y * k + oy, (b.x - a.x) * k, (b.y - a.y) * k);
  }

  // ---------- interação ----------
  noEm(p) { let r = null; for (const n of this.vis.nos.values()) { const q = this.pos.get(n.id), d = this.dim(n); if (q && Math.abs(p.x - q.x) <= d.w / 2 && Math.abs(p.y - q.y) <= d.h / 2) r = n; } return r; }
  eloEm(p) { const par = new Map(), tol = 7 / this.v.k; let m = null, md = tol; for (const e of this.vis.elos.values()) { const a = this.pos.get(e.de), b = this.pos.get(e.para); if (!a || !b) continue; const pk = e.de < e.para ? e.de + e.para : e.para + e.de, i = par.get(pk) || 0; par.set(pk, i + 1); if (p.x < Math.min(a.x, b.x) - 80 || p.x > Math.max(a.x, b.x) + 80 || p.y < Math.min(a.y, b.y) - 80 || p.y > Math.max(a.y, b.y) + 80) continue; const g = this._geo(e, a, b, i); for (let t = 0; t <= 1; t += .04) { const u = 1 - t, x = u * u * a.x + 2 * u * t * g.cx + t * t * g.fx, y = u * u * a.y + 2 * u * t * g.cy + t * t * g.fy, d = Math.hypot(p.x - x, p.y - y); if (d < md) { md = d; m = e; } } } return m; }
  membros(n) { return n.membros || [n.id]; }
  selecionar(ids, elos = [], { soma = false } = {}) { if (!soma) { this.sel.clear(); this.selElo.clear(); } for (const i of ids) if (this.g.nos.has(i)) this.sel.add(i); for (const e of elos) if (this.g.elos.has(e)) this.selElo.add(e); this.ev.selecao?.(); this.pedir(); }
  _eventos() {
    const c = this.c, pt = e => { const r = c.getBoundingClientRect(); return { px: e.clientX - r.left, py: e.clientY - r.top }; }, toques = new Map(); let longo = 0, gesto = null;
    c.addEventListener('pointerdown', e => {
      if (!this.g) return; c.setPointerCapture(e.pointerId); c.focus({ preventScroll: true }); const { px, py } = pt(e), p = this.mundo(px, py); this.alvo = null; clearTimeout(longo);
      if (e.pointerType === 'touch') { toques.set(e.pointerId, { px, py }); if (toques.size === 2) { const [a, b] = toques.values(); gesto = { d: Math.hypot(a.px - b.px, a.py - b.py), mx: (a.px + b.px) / 2, my: (a.py + b.py) / 2 }; this.arr = null; return; } longo = setTimeout(() => { this.arr = null; toques.clear(); this._menu(p, e); }, 520); }
      if (e.button === 2) return;
      const n = this.noEm(p), pan = e.button === 1 || this.espaco || this.ferramenta === 'mover' || (e.pointerType === 'touch' && !n);
      if (pan) { this.arr = { modo: 'pan', px, py, px0: px, py0: py, toque: e.pointerType === 'touch' }; c.style.cursor = 'grabbing'; return; }
      const alca = this.sobre && this.vis.nos.get(this.sobre); if (alca) { const q = this.pos.get(alca.id), d = this.dim(alca); if (!alca.membros && this.forma === 'etiquetas' && Math.hypot(p.x - q.x - d.w / 2 - 1, p.y - q.y) < 9 / Math.min(1, this.v.k)) { this.arr = { modo: 'ligar', id: alca.id, b: p }; return; } }
      if (n) {
        const m = this.membros(n), ja = m.every(i => this.sel.has(i)), mais = e.shiftKey || e.ctrlKey || e.metaKey;
        if (e.altKey && !n.membros) { this.arr = { modo: 'ligar', id: n.id, b: p }; return; }
        if (mais) { if (ja) { m.forEach(i => this.sel.delete(i)); this.ev.selecao?.(); this.pedir(); return; } this.selecionar(m, [], { soma: true }); } else if (!ja) this.selecionar(m);
        const pos = new Map(); for (const v of this.vis.nos.values()) if (this.selecionado(v)) pos.set(v.id, { ...this.pos.get(v.id) }); this.arr = { modo: 'mover', ini: p, pos, mexeu: false, n, so: !mais && ja };
      } else { const el = this.eloEm(p); if (el) { this.selecionar([], el.membros || [el.id], { soma: e.shiftKey }); return; } this.arr = { modo: 'laco', a: p, b: p, soma: e.shiftKey, antes: new Set(this.sel) }; }
    });
    c.addEventListener('pointermove', e => {
      if (!this.g) return; const { px, py } = pt(e), p = this.mundo(px, py), A = this.arr;
      if (toques.has(e.pointerId)) { const t0 = toques.get(e.pointerId); if (Math.hypot(px - t0.px, py - t0.py) > 6) clearTimeout(longo); if (toques.size === 2) { toques.set(e.pointerId, { px, py }); const [a, b] = toques.values(), d = Math.hypot(a.px - b.px, a.py - b.py), mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2; this.zoom(d / gesto.d, mx, my); this.v.x -= (mx - gesto.mx) / this.v.k; this.v.y -= (my - gesto.my) / this.v.k; gesto = { d, mx, my }; this.pedir(); return; } }
      if (!A) { if (e.pointerType === 'touch') return; const n = this.noEm(p) || (this.sobre && (() => { const a = this.vis.nos.get(this.sobre), q = a && this.pos.get(a.id); return q && Math.hypot(p.x - q.x - this.dim(a).w / 2, p.y - q.y) < 12 / this.v.k ? a : null; })()); const id = n?.id || null; if (id !== this.sobre) { this.sobre = id; this.ev.sobre?.(n, e); this.pedir(); } c.style.cursor = this.ferramenta === 'mover' || this.espaco ? 'grab' : n ? 'pointer' : 'default'; return; }
      if (A.modo === 'pan') { this.v.x -= (px - A.px) / this.v.k; this.v.y -= (py - A.py) / this.v.k; A.px = px; A.py = py; }
      else if (A.modo === 'mover') { const dx = p.x - A.ini.x, dy = p.y - A.ini.y; if (!A.mexeu && Math.hypot(dx, dy) * this.v.k < 4) return; A.mexeu = true; for (const [id, o] of A.pos) Object.assign(this.pos.get(id), { x: o.x + dx, y: o.y + dy }); }
      else if (A.modo === 'laco') { A.b = p; const x0 = Math.min(A.a.x, p.x), x1 = Math.max(A.a.x, p.x), y0 = Math.min(A.a.y, p.y), y1 = Math.max(A.a.y, p.y); this.sel = new Set(A.soma ? A.antes : []); if (!A.soma) this.selElo.clear(); for (const n of this.vis.nos.values()) { const q = this.pos.get(n.id); if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1) this.membros(n).forEach(i => this.sel.add(i)); } }
      else if (A.modo === 'ligar') { A.b = p; this.sobre = this.noEm(p)?.id || A.id; }
      this.pedir();
    });
    const fim = e => {
      clearTimeout(longo); toques.delete(e.pointerId); const A = this.arr; this.arr = null; c.style.cursor = ''; if (!A) return; const { px, py } = pt(e), p = this.mundo(px, py);
      if (A.modo === 'mover') { if (A.mexeu) { const dx = p.x - A.ini.x, dy = p.y - A.ini.y; this.g.fazer('mover', g => { for (const [id, o] of A.pos) for (const m of this.membros(this.vis.nos.get(id))) g.mudarNo(m, { x: o.x + dx, y: o.y + dy }); }); } else if (A.so) this.selecionar(this.membros(A.n)); }
      else if (A.modo === 'laco') this.ev.selecao?.();
      else if (A.modo === 'pan' && A.toque && Math.hypot(px - A.px0, py - A.py0) < 6) { const el = this.eloEm(p); this.selecionar([], el ? el.membros || [el.id] : []); }
      else if (A.modo === 'ligar') { const n = this.noEm(p); if (n && n.id !== A.id && !n.membros) this.ev.ligar?.(A.id, n.id); else if (!n) this.ev.ligarNovo?.(A.id, p, e); }
      this.pedir();
    };
    c.addEventListener('pointerup', fim); c.addEventListener('pointercancel', e => { toques.delete(e.pointerId); clearTimeout(longo); this.arr = null; this.pedir(); });
    c.addEventListener('dblclick', e => { const { px, py } = pt(e), p = this.mundo(px, py), n = this.noEm(p); if (n) this.ev.abrir?.(n); else this.ev.vazio?.(p, e); });
    c.addEventListener('wheel', e => { e.preventDefault(); const { px, py } = pt(e); this.zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .01 : .0016)), px, py); }, { passive: false });
    c.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType === 'touch') return; const { px, py } = pt(e); this._menu(this.mundo(px, py), e); });
    addEventListener('keydown', e => { if (e.code === 'Space' && document.activeElement === c) { this.espaco = true; e.preventDefault(); } }); addEventListener('keyup', e => { if (e.code === 'Space') this.espaco = false; });
  }
  _menu(p, e) { const n = this.noEm(p); if (n) { const m = this.membros(n); if (!m.every(i => this.sel.has(i))) this.selecionar(m); return this.ev.menuNo?.(n, e); } const el = this.eloEm(p); if (el) { this.selecionar([], el.membros || [el.id]); return this.ev.menuElo?.(el, e); } this.ev.menuVazio?.(p, e); }
}
