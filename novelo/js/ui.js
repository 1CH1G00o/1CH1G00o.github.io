// Peças de interface: elementos, menus, janelas e avisos.
import { ICONES } from './icones.js';
import { tipo, corTipo } from './tipos.js';
export const $ = (s, r = document) => r.querySelector(s);
export const ic = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', ICONES[n] || ICONES.tag); s.append(p); return s; };
/** h('button.bt', {onclick}, 'texto', filho...) — texto sempre entra como texto, nunca como HTML. */
export function h(sel, at, ...f) {
  if (at instanceof Node || typeof at !== 'object' || at === null || Array.isArray(at)) { f.unshift(at); at = {}; }
  const [tag, ...cls] = sel.split('.'), el = document.createElement(tag || 'div'); if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(at)) { if (v == null || v === false) continue; if (k === 'style') el.style.cssText = v; else if (k in el && !/^aria|^data|^list$|^role$/.test(k)) el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
  if (tag === 'button' && !at.type) el.type = 'button';
  el.append(...f.flat(9).filter(x => x != null && x !== false && x !== '')); return el;
}
/** Troca o conteúdo ignorando vazios (replaceChildren escreveria "null"). */
export const por = (el, ...f) => el.replaceChildren(...f.flat(9).filter(x => x != null && x !== false && x !== ''));
export const selo = t => { const s = h('span.sel', { style: `background:${corTipo(t)}` }, ic(tipo(t).icone)); return s; };
export const btIc = (i, rot, fn, at = {}) => h('button.ic', { title: rot, 'aria-label': rot, onclick: fn, ...at }, ic(i));

let aberto = null;
export function fecharMenu() { aberto?.el.remove(); aberto?.dono?.setAttribute('aria-expanded', 'false'); aberto = null; }
export function posicionar(el, x, y) { document.body.append(el); const r = el.getBoundingClientRect(); el.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px'; el.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px'; }
export function abrirFlutuante(el, x, y, dono) { fecharMenu(); posicionar(el, x, y); aberto = { el, dono }; dono?.setAttribute('aria-expanded', 'true'); }
/** itens: [icone, rótulo, ação, {tecla, off, on}] ou null para separador. */
export function menu(itens, x, y, dono) {
  const el = h('div.menu', { role: 'menu' }, itens.map(i => !i ? h('hr') : h('button', { role: 'menuitem', disabled: i[3]?.off, onclick: () => { fecharMenu(); i[2](); } }, ic(i[0]), i[1], i[3]?.tecla && h('kbd', i[3].tecla), i[3]?.on && h('span.on', ic('check')))));
  el.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const l = [...el.querySelectorAll('button:not(:disabled)')], k = l.indexOf(document.activeElement); l[(k + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); } };
  abrirFlutuante(el, x, y, dono); el.querySelector('button:not(:disabled)')?.focus({ focusVisible: false });
}
addEventListener('pointerdown', e => { if (aberto && !aberto.el.contains(e.target) && !aberto.dono?.contains(e.target)) fecharMenu(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && aberto) { fecharMenu(); e.stopPropagation(); } }, true);
addEventListener('blur', () => { if (document.activeElement?.tagName !== 'IFRAME') fecharMenu(); }); addEventListener('resize', fecharMenu);

/** Janela modal. botoes: [[rótulo, fn, principal]]; fn devolvendo false mantém aberta. Resolve com o valor da fn. */
export function janela(titulo, corpo, botoes = [], { largura, classe } = {}) {
  return new Promise(ok => {
    let r; const fechar = v => { r = v; d.close(); };
    const erro = h('p', { role: 'alert', hidden: true, style: 'color:var(--fio-t)' }), c = h('div.corpo', corpo, erro);
    const agir = async fn => { try { erro.hidden = true; const v = await fn(fechar); if (v !== false) fechar(v ?? true); } catch (e) { erro.textContent = e.message; erro.hidden = false; } };
    const d = h('dialog' + (classe ? '.' + classe : ''), { style: largura ? `--w:${largura}px` : '', 'aria-label': titulo }, titulo && !classe && h('header', h('h2', titulo), btIc('x', 'Fechar', () => d.close())), c, botoes.length ? h('footer', botoes.map(([t, fn, p]) => h('button.bt' + (p ? '.p' : ''), { onclick: () => agir(fn) }, t))) : null);
    d.onclose = () => { d.remove(); ok(r); }; d.onclick = e => { if (e.target === d) d.close(); };
    d.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.target.dataset.livre) { const p = botoes.find(b => b[2]); if (p) { e.preventDefault(); agir(p[1]); } } };
    document.body.append(d); d.showModal(); d.fechar = fechar; (c.querySelector('[autofocus]') || c.querySelector('input,textarea,select'))?.focus();
  });
}
export const confirmar = (titulo, texto, sim = 'Continuar') => janela(titulo, h('p', texto), [['Cancelar', () => false || undefined, false], [sim, () => 'sim', true]].map(([t, f, p]) => p ? [t, f, p] : [t, fechar => { fechar(null); return false; }]));
export async function pedir(titulo, rotulo, valor = '', { tipo: tp = 'text', sim = 'Salvar', texto } = {}) { const i = h('input', { type: tp, value: valor, autofocus: true, autocomplete: tp === 'password' ? 'new-password' : 'off' }); return janela(titulo, [texto && h('p', texto), h('label.cp', h('span', rotulo), i)], [[sim, () => { if (!i.value.trim()) throw Error('Preencha este campo.'); return i.value; }, true]]); }
export const campo = (rot, el, extra) => h('label.cp', h('span', rot, extra), el);
export const opcoes = (l, v, at = {}) => { const s = h('select', at, l.map(([k, n]) => h('option', { value: k }, n))); s.value = v; return s; };
export function avisar(texto, { erro = false, acao, tempo = erro ? 8000 : 4500 } = {}) { const a = h('div.aviso' + (erro ? '.erro' : ''), h('span', texto), acao && h('button', { onclick: () => { a.remove(); acao[1](); } }, acao[0])); $('#avisos').append(a); while ($('#avisos').children.length > 4) $('#avisos').firstChild.remove(); setTimeout(() => a.remove(), tempo); }
export function arquivo(aceita, varios = false) { return new Promise(ok => { const i = h('input', { type: 'file', accept: aceita, multiple: varios }); i.onchange = () => ok([...i.files]); i.oncancel = () => ok([]); i.click(); }); }
export const lerUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
