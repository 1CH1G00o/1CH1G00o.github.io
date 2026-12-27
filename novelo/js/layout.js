// Layouts. Recebem [{id,x,y,w,h,tipo}] e [{de,para}] e devolvem Map id -> {x,y}.
export const LAYOUTS = { organico: 'Orgânico', hierarquico: 'Hierárquico', circular: 'Circular', blocos: 'Blocos' };

export function arrumar(nome, nos, elos) {
  if (!nos.length) return new Map();
  const ids = new Set(nos.map(n => n.id)); elos = elos.filter(e => ids.has(e.de) && ids.has(e.para) && e.de !== e.para);
  const pos = { organico, hierarquico, circular, blocos }[nome](nos, elos);
  return pos;
}
const adjacencia = (nos, elos) => { const a = new Map(nos.map(n => [n.id, []])); for (const e of elos) { a.get(e.de).push(e.para); a.get(e.para).push(e.de); } return a; };
function partes(nos, elos) {
  const a = adjacencia(nos, elos), por = new Map(nos.map(n => [n.id, n])), visto = new Set(), r = [];
  for (const n of nos) if (!visto.has(n.id)) { const c = [n.id]; visto.add(n.id); for (let i = 0; i < c.length; i++) for (const v of a.get(c[i])) if (!visto.has(v)) { visto.add(v); c.push(v); } r.push(c.map(i => por.get(i))); }
  return r.sort((x, y) => y.length - x.length);
}
/** Empacota componentes em fileiras, para o conjunto ficar compacto. */
function empacotar(lista, vao = 90) {
  const cx = lista.map(({ pos, nos }) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const n of nos) { const p = pos.get(n.id); a = Math.min(a, p.x - n.w / 2); c = Math.max(c, p.x + n.w / 2); b = Math.min(b, p.y - n.h / 2); d = Math.max(d, p.y + n.h / 2); } return { pos, a, b, w: c - a, h: d - b }; });
  const larg = Math.max(cx[0].w, Math.sqrt(cx.reduce((s, c) => s + (c.w + vao) * (c.h + vao), 0)) * 1.35);
  const r = new Map(); let x = 0, y = 0, alt = 0;
  for (const c of cx.sort((p, q) => q.h - p.h)) { if (x && x + c.w > larg) { x = 0; y += alt + vao; alt = 0; } for (const [id, p] of c.pos) r.set(id, { x: p.x - c.a + x, y: p.y - c.b + y }); x += c.w + vao; alt = Math.max(alt, c.h); }
  return r;
}

function organico(nos, elos) {
  const porNo = new Map(); const ps = partes(nos, elos); ps.forEach((p, i) => p.forEach(n => porNo.set(n.id, i)));
  const es = ps.map(() => []); for (const e of elos) es[porNo.get(e.de)].push(e);
  return empacotar(ps.map((p, i) => ({ nos: p, pos: forcas(p, es[i]) })));
}
function forcas(nos, elos) {
  const n = nos.length, X = new Float64Array(n), Y = new Float64Array(n), vx = new Float64Array(n), vy = new Float64Array(n), idx = new Map(nos.map((o, i) => [o.id, i]));
  if (n === 1) return new Map([[nos[0].id, { x: 0, y: 0 }]]);
  const G = new Float64Array(n); const L = elos.map(e => [idx.get(e.de), idx.get(e.para)]); for (const [a, b] of L) { G[a]++; G[b]++; }
  // partida em espiral do nó mais ligado para fora, em ordem de busca em largura
  const adj = adjacencia(nos, elos), ini = nos.reduce((m, o) => G[idx.get(o.id)] > G[idx.get(m.id)] ? o : m), ordem = [ini.id], visto = new Set(ordem);
  for (let i = 0; i < ordem.length; i++) for (const v of adj.get(ordem[i])) if (!visto.has(v)) { visto.add(v); ordem.push(v); }
  ordem.forEach((id, k) => { const i = idx.get(id), r = 60 * Math.sqrt(k); X[i] = r * Math.cos(k * 2.39996); Y[i] = r * Math.sin(k * 2.39996); });
  const passos = n > 3000 ? 60 : n > 1000 ? 120 : 260, ideal = 165, rep = 40000;
  for (let t = 0; t < passos; t++) {
    const alfa = Math.pow(1 - t / passos, 1.4), arv = n > 80 ? quadtree(X, Y) : null;
    for (let i = 0; i < n; i++) {
      let fx = -X[i] * .012, fy = -Y[i] * .012;
      if (arv) { const f = [fx, fy]; repelir(arv, X[i], Y[i], i, rep, f); fx = f[0]; fy = f[1]; }
      else for (let j = 0; j < n; j++) if (j !== i) { let dx = X[i] - X[j], dy = Y[i] - Y[j] || .1, d2 = dx * dx + dy * dy + 60, k = rep / d2 / Math.sqrt(d2); fx += dx * k; fy += dy * k; }
      vx[i] = (vx[i] + fx * alfa) * .6; vy[i] = (vy[i] + fy * alfa) * .6;
    }
    for (const [a, b] of L) { const dx = X[b] - X[a], dy = Y[b] - Y[a], d = Math.hypot(dx, dy) || 1, alvo = ideal + 5 * Math.sqrt(Math.min(G[a], G[b]) * 12), k = (d - alvo) / d * alfa * .5; const pa = G[b] / (G[a] + G[b]), pb = 1 - pa; vx[a] += dx * k * pa; vy[a] += dy * k * pa; vx[b] -= dx * k * pb; vy[b] -= dy * k * pb; }
    for (let i = 0; i < n; i++) { const m = Math.hypot(vx[i], vy[i]), lim = 60; if (m > lim) { vx[i] *= lim / m; vy[i] *= lim / m; } X[i] += vx[i]; Y[i] += vy[i]; }
  }
  // as etiquetas são largas: abre um pouco na horizontal antes de afastar as que se tocam
  for (let i = 0; i < n; i++) X[i] *= 1.3;
  separar(nos, X, Y, n > 3000 ? 60 : 260);
  return new Map(nos.map((o, i) => [o.id, { x: X[i], y: Y[i] }]));
}
/** Afasta retângulos sobrepostos usando uma grade, para os rótulos não se atropelarem. */
function separar(nos, X, Y, voltas = 40) {
  const cw = Math.max(...nos.map(n => n.w)) + 14, ch = Math.max(...nos.map(n => n.h)) + 14;
  for (let v = 0; v < voltas; v++) {
    const g = new Map(); let mexeu = false;
    nos.forEach((_, i) => { const k = Math.floor(X[i] / cw) + ',' + Math.floor(Y[i] / ch); (g.get(k) || g.set(k, []).get(k)).push(i); });
    for (let i = 0; i < nos.length; i++) { const cx = Math.floor(X[i] / cw), cy = Math.floor(Y[i] / ch);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of g.get((cx + a) + ',' + (cy + b)) || []) if (j > i) {
        const dx = X[j] - X[i], dy = Y[j] - Y[i], sx = (nos[i].w + nos[j].w) / 2 + 12 - Math.abs(dx), sy = (nos[i].h + nos[j].h) / 2 + 12 - Math.abs(dy);
        if (sx > 0 && sy > 0) { mexeu = true; if (sy < sx) { const m = sy / 2 * (dy < 0 ? -1 : 1); Y[i] -= m; Y[j] += m; } else { const m = sx / 2 * (dx < 0 ? -1 : 1); X[i] -= m; X[j] += m; } }
      } }
    if (!mexeu) break;
  }
}
function quadtree(X, Y) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < X.length; i++) { a = Math.min(a, X[i]); b = Math.min(b, Y[i]); c = Math.max(c, X[i]); d = Math.max(d, Y[i]); }
  const raiz = { x: a, y: b, s: Math.max(c - a, d - b) + 1, m: 0, cx: 0, cy: 0, f: null, i: -1 };
  const por = (q, i, prof) => {
    if (q.m === 0) { q.i = i; q.m = 1; q.cx = X[i]; q.cy = Y[i]; return; }
    if (!q.f && prof < 24) { q.f = []; const o = q.i; q.i = -1; filho(q, o, prof); }
    q.cx = (q.cx * q.m + X[i]) / (q.m + 1); q.cy = (q.cy * q.m + Y[i]) / (q.m + 1); q.m++;
    if (q.f) filho(q, i, prof);
  };
  const filho = (q, i, prof) => { const s = q.s / 2, dx = X[i] >= q.x + s ? 1 : 0, dy = Y[i] >= q.y + s ? 1 : 0, k = dx + 2 * dy; q.f[k] ||= { x: q.x + dx * s, y: q.y + dy * s, s, m: 0, cx: 0, cy: 0, f: null, i: -1 }; por(q.f[k], i, prof + 1); };
  for (let i = 0; i < X.length; i++) por(raiz, i, 0);
  return raiz;
}
function repelir(q, x, y, i, rep, f) {
  if (!q || q.i === i && q.m === 1) return;
  const dx = x - q.cx, dy = y - q.cy, d2 = dx * dx + dy * dy + 60;
  if (!q.f || q.s * q.s < .7 * d2) { const k = rep * q.m / d2 / Math.sqrt(d2); f[0] += dx * k; f[1] += dy * k; return; }
  for (const c of q.f) if (c) repelir(c, x, y, i, rep, f);
}

function camadas(nos, elos) {
  const ent = new Map(nos.map(n => [n.id, 0])), sai = new Map(nos.map(n => [n.id, []]));
  for (const e of elos) { ent.set(e.para, ent.get(e.para) + 1); sai.get(e.de).push(e.para); }
  const cam = new Map(); let ini = nos.filter(n => !ent.get(n.id)).map(n => n.id);
  if (!ini.length) ini = [nos.reduce((m, n) => sai.get(n.id).length > sai.get(m.id).length ? n : m).id];
  const adj = adjacencia(nos, elos), fila = [...ini]; ini.forEach(i => cam.set(i, 0));
  for (let k = 0; k < fila.length; k++) for (const v of sai.get(fila[k])) if (!cam.has(v)) { cam.set(v, cam.get(fila[k]) + 1); fila.push(v); }
  for (const n of nos) if (!cam.has(n.id)) { const v = adj.get(n.id).find(i => cam.has(i)); cam.set(n.id, v ? cam.get(v) + 1 : 0); }
  return cam;
}
function hierarquico(nos, elos) {
  const ps = partes(nos, elos), dono = new Map(); ps.forEach((p, i) => p.forEach(n => dono.set(n.id, i)));
  const es = ps.map(() => []); for (const e of elos) es[dono.get(e.de)].push(e);
  return empacotar(ps.map((p, i) => {
    const cam = camadas(p, es[i]), adj = adjacencia(p, es[i]), linhas = []; for (const n of p) (linhas[cam.get(n.id)] ||= []).push(n);
    const L = linhas.filter(Boolean), ord = new Map(); L.forEach(l => l.forEach((n, k) => ord.set(n.id, k / l.length)));
    for (let v = 0; v < 8; v++) for (const l of v % 2 ? [...L].reverse() : L) { // baricentro, para reduzir cruzamentos
      const b = new Map(l.map(n => { const a = adj.get(n.id).filter(x => cam.get(x) !== cam.get(n.id)); return [n.id, a.length ? a.reduce((s, x) => s + ord.get(x), 0) / a.length : ord.get(n.id)]; }));
      l.sort((x, y) => b.get(x.id) - b.get(y.id)); l.forEach((n, k) => ord.set(n.id, (k + .5) / l.length));
    }
    const pos = new Map(); let y = 0;
    for (const l of L) { // camadas largas quebram em várias fileiras
      const max = Math.max(8, Math.ceil(Math.sqrt(l.length) * 2.2));
      for (let k = 0; k < l.length; k += max) { const f = l.slice(k, k + max), larg = f.reduce((s, n) => s + n.w + 22, -22); let x = -larg / 2; for (const n of f) { pos.set(n.id, { x: x + n.w / 2, y }); x += n.w + 22; } y += 62; }
      y += 70;
    }
    return { nos: p, pos };
  }));
}
function circular(nos, elos) {
  const ps = partes(nos, elos), adjT = adjacencia(nos, elos);
  return empacotar(ps.map(p => {
    if (p.length === 1) return { nos: p, pos: new Map([[p[0].id, { x: 0, y: 0 }]]) };
    // o mais ligado no centro; os demais em anéis conforme a distância
    const c = p.reduce((m, n) => adjT.get(n.id).length > adjT.get(m.id).length ? n : m), dist = new Map([[c.id, 0]]), fila = [c.id];
    for (let i = 0; i < fila.length; i++) for (const v of adjT.get(fila[i])) if (!dist.has(v)) { dist.set(v, dist.get(fila[i]) + 1); fila.push(v); }
    const aneis = []; for (const id of fila) (aneis[dist.get(id)] ||= []).push(id);
    const larg = new Map(p.map(n => [n.id, n.w])), pos = new Map([[c.id, { x: 0, y: 0 }]]); let R = 0;
    for (const a of aneis.slice(1)) { let resto = a, r0 = R; while (resto.length) { r0 += 150; const cab = Math.max(6, Math.floor(2 * Math.PI * r0 / 74)); const f = resto.slice(0, cab); f.forEach((id, k) => { const t = 2 * Math.PI * k / f.length - Math.PI / 2; pos.set(id, { x: r0 * Math.cos(t) * 1.25, y: r0 * Math.sin(t) }); }); resto = resto.slice(cab); } R = r0; }
    const X = p.map(n => pos.get(n.id).x), Y = p.map(n => pos.get(n.id).y); separar(p, X, Y, 20); p.forEach((n, i) => pos.set(n.id, { x: X[i], y: Y[i] }));
    return { nos: p, pos };
  }), 130);
}
function blocos(nos, elos) {
  const grau = new Map(nos.map(n => [n.id, 0])); for (const e of elos) { grau.set(e.de, grau.get(e.de) + 1); grau.set(e.para, grau.get(e.para) + 1); }
  const g = new Map(); for (const n of nos) (g.get(n.tipo) || g.set(n.tipo, []).get(n.tipo)).push(n);
  return empacotar([...g.values()].map(l => {
    l.sort((a, b) => grau.get(b.id) - grau.get(a.id)); const col = Math.max(1, Math.ceil(Math.sqrt(l.length / 3))), w = Math.max(...l.map(n => n.w)) + 16, h = Math.max(...l.map(n => n.h)) + 12;
    return { nos: l, pos: new Map(l.map((n, i) => [n.id, { x: (i % col) * w, y: Math.floor(i / col) * h }])) };
  }), 70);
}
