// Modelo do grafo. Os objetos são imutáveis: toda mudança troca o objeto dentro de uma transação,
// e a lista de trocas serve ao mesmo tempo para desfazer, salvar e sincronizar com a equipe.
export const uid = () => (globalThis.crypto?.randomUUID?.() || Math.random().toString(16).slice(2) + Date.now().toString(16)).replace(/-/g, '').slice(0, 16);

export class Grafo {
  constructor(nome = 'Sem título', id = uid()) {
    this.id = id; this.nome = nome;
    this.nos = new Map(); this.elos = new Map();
    this.viz = new Map();           // id do nó -> Set de ids de elos
    this.passado = []; this.futuro = []; this.tx = null;
    this.versao = 0; this.ouvintes = new Set();
    this.colecoes = { ativo: true, minimo: 25 };
    this._idx = new Map();          // tipo|valor -> id
  }
  static chave(t, v) { return t + '|' + String(v).trim().toLowerCase(); }
  ouvir(f) { this.ouvintes.add(f); return () => this.ouvintes.delete(f); }

  _troca(mapa, id, depois) {
    const m = mapa === 'n' ? this.nos : this.elos, antes = m.get(id);
    if (mapa === 'n') {
      if (antes) { const k = Grafo.chave(antes.tipo, antes.valor); if (this._idx.get(k) === id) this._idx.delete(k); }
      if (depois) { this._idx.set(Grafo.chave(depois.tipo, depois.valor), id); if (!this.viz.has(id)) this.viz.set(id, new Set()); }
      else this.viz.delete(id);
    } else {
      if (antes) { this.viz.get(antes.de)?.delete(id); this.viz.get(antes.para)?.delete(id); }
      if (depois) for (const p of [depois.de, depois.para]) { if (!this.viz.has(p)) this.viz.set(p, new Set()); this.viz.get(p).add(id); }
    }
    if (depois) m.set(id, depois); else m.delete(id);
    return [mapa, id, antes ?? null, depois ?? null];
  }
  por(mapa, obj) { if (!this.tx) throw Error('mudança fora de transação'); this.tx.push(this._troca(mapa, obj.id, obj)); return obj; }
  tirar(mapa, id) { if ((mapa === 'n' ? this.nos : this.elos).has(id)) this.tx.push(this._troca(mapa, id, null)); }

  /** Agrupa mudanças num passo que pode ser desfeito. */
  fazer(rotulo, fn, { origem = 'local' } = {}) {
    if (this.tx) return fn(this);
    this.tx = []; let r;
    try { r = fn(this); }
    catch (e) { for (const [m, id, antes] of this.tx.reverse()) this._troca(m, id, antes); this.tx = null; throw e; }
    const mud = this.tx; this.tx = null;
    if (mud.length) { this.passado.push({ rotulo, mud }); if (this.passado.length > 200) this.passado.shift(); this.futuro = []; this._avisar(mud, origem); }
    return r;
  }
  /** Junta o último passo ao anterior, para um único desfazer cobrir os dois. */
  juntar() { if (this.passado.length > 1) { const b = this.passado.pop(); this.passado.at(-1).mud.push(...b.mud); } }
  _avisar(mud, origem) { this.versao++; for (const f of this.ouvintes) f(mud, origem); }
  desfazer() {
    const p = this.passado.pop(); if (!p) return null;
    const mud = [...p.mud].reverse().map(([m, id, antes]) => this._troca(m, id, antes));
    this.futuro.push(p); this._avisar(mud, 'local'); return p.rotulo;
  }
  refazer() {
    const p = this.futuro.pop(); if (!p) return null;
    const mud = p.mud.map(([m, id, , depois]) => this._troca(m, id, depois));
    this.passado.push(p); this._avisar(mud, 'local'); return p.rotulo;
  }
  /** Aplica mudanças vindas de fora, sem entrar no histórico local. */
  aplicarRemoto(lista) {
    const mud = [];
    for (const [m, id, depois] of [...lista].sort((a, b) => (a[0] === 'n' ? 0 : 1) - (b[0] === 'n' ? 0 : 1))) mud.push(this._troca(m, id, depois));
    for (const [id, e] of [...this.elos]) if (!this.nos.has(e.de) || !this.nos.has(e.para)) mud.push(this._troca('e', id, null));
    if (mud.length) this._avisar(mud, 'remoto');
  }

  // ---------- edição ----------
  achar(tipo, valor) { return this.nos.get(this._idx.get(Grafo.chave(tipo, valor))); }
  novoNo({ tipo, valor, props = {}, notas = '', marca = 0, peso = 0, x, y, anexos = [], fonte = 'manual' }) {
    return this.por('n', { id: uid(), tipo, valor: String(valor).trim(), props, notas, marca, peso, x: x ?? null, y: y ?? null, anexos, fonte, criado: Date.now() });
  }
  mudarNo(id, m) { const n = this.nos.get(id); if (n) return this.por('n', { ...n, ...m }); }
  mudarElo(id, m) { const e = this.elos.get(id); if (e) return this.por('e', { ...e, ...m }); }
  ligar(de, para, { rotulo = '', props = {}, cor = '', traco = 'cheio', largura = 1, fonte = 'manual' } = {}) {
    if (de === para || !this.nos.has(de) || !this.nos.has(para)) return null;
    for (const id of this.viz.get(de)) { const e = this.elos.get(id); if (e.de === de && e.para === para && e.rotulo === rotulo) return e; }
    return this.por('e', { id: uid(), de, para, rotulo, props, cor, traco, largura, fonte, criado: Date.now() });
  }
  apagarNo(id) { for (const e of [...(this.viz.get(id) || [])]) this.tirar('e', e); this.tirar('n', id); }
  /** Funde vários nós no primeiro, somando propriedades, notas, anexos e vínculos. */
  fundir(ids) {
    const [alvo, ...resto] = ids; let n = this.nos.get(alvo);
    for (const id of resto) {
      const o = this.nos.get(id); if (!o) continue;
      n = { ...n, props: { ...o.props, ...n.props }, notas: [n.notas, o.notas].filter(Boolean).join('\n'), anexos: [...n.anexos, ...o.anexos], peso: Math.max(n.peso, o.peso), marca: n.marca || o.marca };
      if (o.valor !== n.valor && !n.props.tambem?.includes(o.valor)) n.props.tambem = [n.props.tambem, o.valor].filter(Boolean).join('; ');
      const elos = [...this.viz.get(id)].map(e => this.elos.get(e));
      this.apagarNo(id);
      for (const e of elos) this.ligar(e.de === id ? alvo : e.de, e.para === id ? alvo : e.para, e);
    }
    this.por('n', n); return n;
  }

  // ---------- consultas ----------
  entradas(id) { return [...(this.viz.get(id) || [])].map(e => this.elos.get(e)).filter(e => e.para === id); }
  saidas(id) { return [...(this.viz.get(id) || [])].map(e => this.elos.get(e)).filter(e => e.de === id); }
  vizinhos(id, dir = 'todos') {
    const r = new Set();
    for (const eid of this.viz.get(id) || []) { const e = this.elos.get(eid); if (e.de === id && dir !== 'pais') r.add(e.para); if (e.para === id && dir !== 'filhos') r.add(e.de); }
    r.delete(id); return r;
  }
  caminho(a, b) {
    const veio = new Map([[a, null]]), fila = [a];
    for (let i = 0; i < fila.length; i++) {
      if (fila[i] === b) { const r = []; for (let p = b; p !== null; p = veio.get(p)) r.unshift(p); return r; }
      for (const v of this.vizinhos(fila[i])) if (!veio.has(v)) { veio.set(v, fila[i]); fila.push(v); }
    }
    return null;
  }
  componentes() {
    const visto = new Set(), r = [];
    for (const id of this.nos.keys()) if (!visto.has(id)) {
      const c = [id]; visto.add(id);
      for (let i = 0; i < c.length; i++) for (const v of this.vizinhos(c[i])) if (!visto.has(v)) { visto.add(v); c.push(v); }
      r.push(c);
    }
    return r.sort((a, b) => b.length - a.length);
  }

  // ---------- métricas ----------
  metrica(nome) {
    if (this._met?.v === this.versao && this._met[nome]) return this._met[nome];
    if (this._met?.v !== this.versao) this._met = { v: this.versao };
    const ids = [...this.nos.keys()], r = new Map();
    if (nome === 'entradas' || nome === 'saidas') for (const id of ids) r.set(id, this[nome](id).length);
    else if (nome === 'vinculos') for (const id of ids) r.set(id, this.viz.get(id).size);
    else if (nome === 'peso') for (const id of ids) r.set(id, +this.nos.get(id).peso || 0);
    else if (nome === 'pagerank') {
      let v = new Map(ids.map(i => [i, 1 / ids.length])); const sai = new Map(ids.map(i => [i, this.saidas(i)]));
      for (let k = 0; k < 30; k++) {
        const nv = new Map(ids.map(i => [i, 0])); let solto = 0;
        for (const i of ids) { const s = sai.get(i); if (!s.length) solto += v.get(i); for (const e of s) nv.set(e.para, nv.get(e.para) + v.get(i) / s.length); }
        for (const i of ids) nv.set(i, .15 / ids.length + .85 * (nv.get(i) + solto / ids.length));
        v = nv;
      }
      for (const i of ids) r.set(i, v.get(i));
    } else if (nome === 'intermediacao') { // Brandes; por amostra em grafos grandes
      for (const i of ids) r.set(i, 0);
      const passo = Math.max(1, Math.floor(ids.length / 400));
      const adj = new Map(ids.map(i => [i, [...this.vizinhos(i)]]));
      for (let k = 0; k < ids.length; k += passo) {
        const s = ids[k], pilha = [], pred = new Map(), sig = new Map([[s, 1]]), d = new Map([[s, 0]]), fila = [s];
        for (let q = 0; q < fila.length; q++) { const v = fila[q]; pilha.push(v); for (const w of adj.get(v)) { if (!d.has(w)) { d.set(w, d.get(v) + 1); fila.push(w); } if (d.get(w) === d.get(v) + 1) { sig.set(w, (sig.get(w) || 0) + sig.get(v)); (pred.get(w) || pred.set(w, []).get(w)).push(v); } } }
        const dep = new Map();
        while (pilha.length) { const w = pilha.pop(); for (const v of pred.get(w) || []) dep.set(v, (dep.get(v) || 0) + sig.get(v) / sig.get(w) * (1 + (dep.get(w) || 0))); if (w !== s) r.set(w, r.get(w) + (dep.get(w) || 0) * passo / 2); }
      }
    } else if (nome === 'comunidade') { // propagação de rótulos determinística
      for (const i of ids) r.set(i, i);
      for (let k = 0; k < 12; k++) {
        let mudou = false;
        for (const i of ids) { const ct = new Map(); for (const v of this.vizinhos(i)) ct.set(r.get(v), (ct.get(r.get(v)) || 0) + 1); let m = r.get(i), q = ct.get(m) || 0; for (const [l, n] of ct) if (n > q || (n === q && l < m)) { m = l; q = n; } if (m !== r.get(i)) { r.set(i, m); mudou = true; } }
        if (!mudou) break;
      }
      const ordem = new Map(); for (const l of r.values()) ordem.set(l, (ordem.get(l) || 0) + 1);
      const pos = new Map([...ordem].sort((a, b) => b[1] - a[1]).map(([l], i) => [l, i])); for (const i of ids) r.set(i, pos.get(r.get(i)));
    }
    return this._met[nome] = r;
  }

  // ---------- coleções ----------
  /** Visão usada na tela: nós do mesmo tipo com exatamente os mesmos vínculos viram uma coleção. */
  visao() {
    const c = this.colecoes, k = this.versao + '|' + c.ativo + '|' + c.minimo;
    if (this._vis?.k === k) return this._vis;
    const nos = new Map(), elos = new Map(), dono = new Map();
    const grupos = new Map();
    if (c.ativo) for (const n of this.nos.values()) {
      if (n.solto || !this.viz.get(n.id).size) continue;
      const s = [...this.viz.get(n.id)].map(e => this.elos.get(e)).map(e => e.de === n.id ? '>' + e.para + e.rotulo : '<' + e.de + e.rotulo).sort().join(',');
      const g = n.tipo + '#' + s; (grupos.get(g) || grupos.set(g, []).get(g)).push(n);
    }
    for (const m of grupos.values()) if (m.length >= c.minimo) {
      const p = m[0], id = 'c:' + p.id;
      nos.set(id, { id, tipo: p.tipo, valor: `${m.length}`, membros: m.map(n => n.id), x: p.x, y: p.y, marca: 0, props: {}, anexos: [], notas: '' });
      for (const n of m) dono.set(n.id, id);
    }
    for (const n of this.nos.values()) if (!dono.has(n.id)) nos.set(n.id, n);
    for (const e of this.elos.values()) {
      const de = dono.get(e.de) || e.de, para = dono.get(e.para) || e.para;
      if (de === e.de && para === e.para) elos.set(e.id, e);
      else { const id = 'c:' + de + para + e.rotulo; const o = elos.get(id); if (o) o.membros.push(e.id); else elos.set(id, { ...e, id, de, para, membros: [e.id] }); }
    }
    return this._vis = { k, nos, elos, dono };
  }

  // ---------- serialização ----------
  exportar() { return { formato: 'novelo', versao: 1, id: this.id, nome: this.nome, colecoes: this.colecoes, nos: [...this.nos.values()], elos: [...this.elos.values()] }; }
  static importar(o, { novoId = false } = {}) {
    if (o?.formato !== 'novelo' || !Array.isArray(o.nos) || !Array.isArray(o.elos)) throw Error('Este arquivo não é um grafo do Novelo.');
    const g = new Grafo(String(o.nome || 'Importado'), novoId || !o.id ? uid() : String(o.id));
    if (o.colecoes) g.colecoes = { ativo: !!o.colecoes.ativo, minimo: Math.max(2, +o.colecoes.minimo || 25) };
    const num = v => Number.isFinite(v) ? v : null;
    for (const n of o.nos) g._troca('n', String(n.id), { notas: '', marca: 0, peso: 0, fonte: 'importado', ...n, id: String(n.id), tipo: String(n.tipo), valor: String(n.valor ?? ''), props: { ...n.props }, anexos: Array.isArray(n.anexos) ? n.anexos : [], x: num(n.x), y: num(n.y) });
    for (const e of o.elos) if (g.nos.has(String(e.de)) && g.nos.has(String(e.para))) g._troca('e', String(e.id), { rotulo: '', props: {}, cor: '', traco: 'cheio', largura: 1, ...e, id: String(e.id), de: String(e.de), para: String(e.para) });
    return g;
  }
}
