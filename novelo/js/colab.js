// Sala de equipe: envia as mudanças locais ao servidor e aplica as dos colegas. Em conflito vale a última.
import { uid } from './grafo.js';
const CORES = ['#2b7fc4', '#3b8f4e', '#8a4fc0', '#c2701c', '#b03a78', '#1d8a86'];
export class Sala {
  constructor(rede, ev) { this.rede = rede; this.ev = ev; this.eu = uid(); this.ativa = false; }
  async entrar(sala, nome, g) {
    this.sala = sala; this.nome = nome; this.g = g; this.fim = new AbortController();
    const r = await this.rede.api('sala', { sala, publicar: { tipo: 'abrir', nome: g.nome, quem: this.eu } }), tem = g.nos.size > 0;
    if (r.vazia) { const l = [...[...g.nos.values()].map(n => ['n', n.id, n]), ...[...g.elos.values()].map(e => ['e', e.id, e])]; if (l.length) await this._pub({ tipo: 'mudancas', lista: l }); this.seq = (await this._pub({ tipo: 'presenca', nome, sel: [] })).seq; }
    else { const s = await this.rede.api('sala', { sala, desde: -1, quem: this.eu }); this.ev.estado(s.estado, tem); this.g = this.ev.grafo(); this.seq = s.seq; await this._pub({ tipo: 'presenca', nome, sel: [] }); }
    this.ativa = true; this.fila = []; this.solta = this.g.ouvir((mud, origem) => { if (origem !== 'remoto') { this.fila.push(...mud.map(([m, id, , d]) => [m, id, d])); this._enviar(); } }); this._ouvir(); this.pulso = setInterval(() => this.presenca(), 25000);
  }
  _pub(ev) { return this.rede.api('sala', { sala: this.sala, publicar: { ...ev, quem: this.eu } }); }
  async _enviar() { if (this.enviando || !this.fila.length) return; this.enviando = true; const l = this.fila; this.fila = []; try { await this._pub({ tipo: 'mudancas', lista: l }); } catch (e) { this.fila = [...l, ...this.fila]; this.ev.erro(e); await new Promise(r => setTimeout(r, 3000)); } this.enviando = false; if (this.ativa) this._enviar(); }
  presenca(sel = this.sel || []) { this.sel = sel; if (this.ativa) this._pub({ tipo: 'presenca', nome: this.nome, sel: sel.slice(0, 200) }).catch(() => {}); }
  falar(texto) { return this._pub({ tipo: 'fala', nome: this.nome, texto: texto.slice(0, 2000), hora: Date.now() }); }
  async _ouvir() {
    while (this.ativa) {
      try {
        const r = await this.rede.api('sala', { sala: this.sala, desde: this.seq, quem: this.eu }, this.fim.signal); if (!this.ativa) return; this.seq = r.seq;
        if (r.estado) { this.ev.estado(r.estado, false); }
        for (const e of r.eventos || []) { if (e.tipo === 'mudancas') { const meus = new Set(this.fila.map(x => x[0] + x[1])); this.g.aplicarRemoto(e.lista.filter(x => !meus.has(x[0] + x[1]))); } else if (e.tipo === 'fala') this.ev.fala(e); }
        const g = Object.entries(r.gente).filter(([k]) => k !== this.eu).map(([k, v]) => ({ id: k, ...v, cor: CORES[parseInt(k.slice(0, 4), 16) % CORES.length] })); this.ev.gente(g);
      } catch (e) { if (!this.ativa) return; this.ev.erro(e); await new Promise(r => setTimeout(r, 4000)); }
    }
  }
  sair() { this.ativa = false; this.fim?.abort(); clearInterval(this.pulso); this.solta?.(); this.ev.gente([]); }
}
