// Tarefas pesadas fora da linha principal, para a tela não travar.
import { arrumar } from './layout.js';
import { assinar, comparar } from './imagem.js';
const OPS = { layout: a => arrumar(a.nome, a.nos, a.elos), assinar: a => ({ ...assinar(a.img), W: a.W, H: a.H }), comparar: a => a.lista.map(b => comparar(a.a, b)) };
onmessage = ({ data: { id, op, args } }) => { try { postMessage({ id, r: OPS[op](args) }); } catch (e) { postMessage({ id, erro: e.message }); } };
