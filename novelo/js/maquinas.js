// Máquinas: roteiros que encadeiam transformações. A linguagem é uma instrução por linha, em português.
import { transformacoes, servePara } from './transformacoes.js';
import { tipos, linhagem } from './tipos.js';
import { MARCAS_NOMES } from './constantes.js';

export const AJUDA = `# Uma instrução por linha. O "conjunto atual" começa com o que você selecionou.
executar dns.mx, dns.ns       roda em paralelo; o resultado vira o conjunto atual
manter tipo ip, rede          fica só com esses tipos
manter valor contém "mail"    ou: não contém, começa com, termina com
manter entradas >= 2          também: saidas, vinculos
tirar tipo frase              o contrário de manter
guardar servidores            dá um nome ao conjunto atual
usar servidores, origem       troca o conjunto atual ("origem" é o ponto de partida)
perguntar "Quais seguir?"     você escolhe quais continuam
marcar vermelho               vermelho, amarelo, verde, azul, roxo
limite 100                    resultados por transformação
apagar                        remove o conjunto atual do grafo
repetir a cada 10 min         recomeça do início até você parar`;

export const PRONTAS = [
  { id: 'pegada1', nome: 'Pegada leve', desc: 'Domínio: servidores, IPs e redes. Só DNS e roteamento.', entrada: 'dominio', roteiro: 'executar dns.mx, dns.ns, dominio.site, dns.a\nguardar nomes\nusar nomes, origem\nmanter tipo dominio, site\nexecutar dns.a\nexecutar ripe.ip\nmanter tipo as\nexecutar ripe.titular' },
  { id: 'pegada2', nome: 'Pegada completa', desc: 'Domínio: subdomínios, registro, IPs, exposição e donos.', entrada: 'dominio', roteiro: 'executar rdap.dominio, dns.email\nusar origem\nexecutar ct.spotter, dns.comuns, dns.mx, dns.ns\nmanter tipo dominio, site\nexecutar dns.a\nmanter tipo ip\nguardar ips\nexecutar ripe.ip, ip.internetdb\nusar ips\nexecutar ip.geo' },
  { id: 'marca', nome: 'Vigiar imitações', desc: 'Domínio: procura grafias e extensões parecidas a cada hora.', entrada: 'dominio', roteiro: 'executar dns.parecidos, dns.tlds\nmarcar vermelho\nexecutar dns.a, dns.mx\nrepetir a cada 60 min' },
  { id: 'empresa', nome: 'Raio-x da empresa', desc: 'CNPJ: sócios, endereço, contatos e domínio do e-mail.', entrada: 'cnpj', roteiro: 'executar br.cnpj\nguardar achados\nmanter tipo email\nexecutar email.dominio\nexecutar rdap.dominio, dns.mx\nusar achados\nmanter tipo local\nexecutar local.gps' },
  { id: 'pessoa', nome: 'Rastro do usuário', desc: 'Nome de usuário: perfis públicos, repositórios e e-mails de commits.', entrada: 'apelido', roteiro: 'executar gh.perfil, gl.perfil, hn.perfil\nusar origem\nexecutar gh.repos\nperguntar "Quais repositórios vale a pena olhar?"\nexecutar gh.autores' },
  { id: 'site', nome: 'Radiografia do site', desc: 'Site: tecnologias, contatos, redes sociais e rastreio. Visita o alvo.', entrada: 'site', roteiro: 'executar web.dados, web.contatos, web.redes, web.rastreio, web.certificado' },
];

const texto = s => (s.match(/"([^"]*)"/)?.[1]);
/** Transforma o roteiro em passos. Lança erro com o número da linha. */
export function compilar(src) {
  const passos = [];
  src.split('\n').forEach((bruta, i) => {
    const l = bruta.replace(/^\s*#.*$/, '').trim(); if (!l) return; const erro = m => { throw Error(`Linha ${i + 1}: ${m}`); };
    const [cmd, ...r] = l.split(/\s+/), resto = r.join(' '), lista = resto.split(/\s*,\s*/).filter(Boolean); let m;
    switch (cmd.toLowerCase()) {
      case 'executar': if (!lista.length) erro('diga quais transformações executar.'); for (const t of lista) if (!transformacoes.has(t) && !/^(script|minha)\./.test(t)) erro(`não existe a transformação "${t}".`); passos.push({ op: 'executar', lista }); break;
      case 'manter': case 'tirar': { const inv = cmd.toLowerCase() === 'tirar';
        if (m = resto.match(/^tipo\s+(.+)$/i)) { const ts = m[1].split(/\s*,\s*/); for (const t of ts) if (!tipos.has(t)) erro(`não existe o tipo "${t}".`); passos.push({ op: 'filtro', inv, tipos: ts }); }
        else if (m = resto.match(/^valor\s+(não contém|nao contem|contém|contem|começa com|comeca com|termina com)\s+"([^"]+)"$/i)) passos.push({ op: 'filtro', inv, texto: m[2].toLowerCase(), como: m[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') });
        else if (m = resto.match(/^(entradas|saidas|saídas|vinculos|vínculos)\s*(>=|<=|=|>|<)\s*(\d+)$/i)) passos.push({ op: 'filtro', inv, metrica: m[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), cmp: m[2], n: +m[3] });
        else erro('não entendi o filtro. Exemplos: tipo ip · valor contém "mail" · entradas >= 2'); break; }
      case 'guardar': if (!/^\w+$/.test(resto) || resto === 'origem') erro('use um nome simples, sem espaços.'); passos.push({ op: 'guardar', nome: resto }); break;
      case 'usar': for (const n of lista) if (n !== 'origem' && !passos.some(p => p.op === 'guardar' && p.nome === n)) erro(`"${n}" ainda não foi guardado.`); if (!lista.length) erro('diga qual conjunto usar.'); passos.push({ op: 'usar', lista }); break;
      case 'perguntar': passos.push({ op: 'perguntar', texto: texto(resto) || 'Quais entidades devem seguir?' }); break;
      case 'marcar': { const k = MARCAS_NOMES.indexOf(resto.toLowerCase()); if (k < 1) erro('cores: ' + MARCAS_NOMES.slice(1).join(', ') + '.'); passos.push({ op: 'marcar', cor: k }); break; }
      case 'limite': if (!(+resto > 0)) erro('informe um número.'); passos.push({ op: 'limite', n: Math.min(10000, +resto) }); break;
      case 'apagar': passos.push({ op: 'apagar' }); break;
      case 'repetir': m = resto.match(/^a cada\s+(\d+)\s*(s|seg|min|h)/i); if (!m) erro('exemplo: repetir a cada 10 min'); passos.push({ op: 'repetir', seg: Math.max(30, +m[1] * { s: 1, seg: 1, min: 60, h: 3600 }[m[2].toLowerCase()]) }); break;
      default: erro(`não conheço "${cmd}".`);
    }
  });
  if (!passos.length) throw Error('O roteiro está vazio.'); return passos;
}
const CMP = { '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, '=': (a, b) => a === b, '>': (a, b) => a > b, '<': (a, b) => a < b };
export function filtrar(g, ids, p) {
  return ids.filter(id => { const n = g.nos.get(id); if (!n) return false; let ok;
    if (p.tipos) ok = linhagem(n.tipo).some(t => p.tipos.includes(t));
    else if (p.metrica) ok = CMP[p.cmp](g.metrica(p.metrica).get(id) || 0, p.n);
    else { const v = n.valor.toLowerCase(); ok = p.como === 'nao contem' ? !v.includes(p.texto) : p.como === 'contem' ? v.includes(p.texto) : p.como === 'comeca com' ? v.startsWith(p.texto) : v.endsWith(p.texto); }
    return ok !== p.inv; });
}
/** amb: { g, executar(ids, transformacoes, limite) -> ids, perguntar(texto, ids) -> ids, esperar(seg), passo(texto), sinal } */
export async function rodarMaquina(passos, origem, amb) {
  const { g } = amb;
  for (let volta = 1; ; volta++) {
    let atual = origem.filter(i => g.nos.has(i)), limite, espera = 0; const salvos = { origem: atual };
    for (const p of passos) {
      if (amb.sinal.aborted) return; atual = atual.filter(i => g.nos.has(i));
      if (p.op === 'executar') { amb.passo(`${p.lista.join(', ')} em ${atual.length}`); const r = new Set(); await Promise.all(p.lista.map(async id => { const t = transformacoes.get(id); if (!t) return amb.passo(`"${id}" não está disponível`); const alvo = atual.filter(i => servePara(t, g.nos.get(i).tipo)); if (alvo.length) for (const x of await amb.executar(alvo, t, limite)) r.add(x); })); atual = [...r]; }
      else if (p.op === 'filtro') atual = filtrar(g, atual, p);
      else if (p.op === 'guardar') salvos[p.nome] = atual;
      else if (p.op === 'usar') atual = [...new Set(p.lista.flatMap(n => salvos[n] || []))];
      else if (p.op === 'perguntar') { if (atual.length) atual = await amb.perguntar(p.texto, atual) || []; }
      else if (p.op === 'marcar') { if (atual.length) g.fazer('marcar', () => atual.forEach(i => g.nos.get(i)?.marca !== p.cor && g.mudarNo(i, { marca: p.cor }))); }
      else if (p.op === 'limite') limite = p.n;
      else if (p.op === 'apagar') { g.fazer('apagar', () => atual.forEach(i => g.apagarNo(i))); atual = []; }
      else if (p.op === 'repetir') { espera = p.seg; break; }
    }
    if (!espera || amb.sinal.aborted) return; amb.passo(`volta ${volta} pronta; próxima em ${espera >= 60 ? Math.round(espera / 60) + ' min' : espera + ' s'}`); await amb.esperar(espera);
  }
}
