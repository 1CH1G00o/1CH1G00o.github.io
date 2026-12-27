// Tipos de entidade: catálogo embutido, tipos do usuário, herança e reconhecimento de texto colado.
const T = (id, nome, grupo, icone, extra = {}) => ({ id, nome, grupo, icone, campos: [], ...extra });
const c = (id, nome, tipo = 'texto') => ({ id, nome, tipo });

export const GRUPOS = {
  infra:    { nome: 'Infraestrutura', cor: '#1f6f8b' },
  pessoas:  { nome: 'Pessoas e contatos', cor: '#b4472e' },
  orgs:     { nome: 'Organizações', cor: '#7a5a14' },
  lugares:  { nome: 'Lugares', cor: '#3f7a3a' },
  financas: { nome: 'Finanças', cor: '#8a3f7d' },
  ameacas:  { nome: 'Ameaças', cor: '#a3203f' },
  coisas:   { nome: 'Objetos e dispositivos', cor: '#5a5f78' },
  conteudo: { nome: 'Conteúdo', cor: '#4a55a8' },
  meus:     { nome: 'Meus tipos', cor: '#2f7d6b' },
};

const EMBUTIDOS = [
  T('dominio', 'Domínio', 'infra', 'globe', { ex: 'exemplo.com.br', campos: [c('registrador', 'Registrador'), c('criado', 'Criado em', 'data'), c('expira', 'Expira em', 'data')] }),
  T('dns', 'Nome DNS', 'infra', 'waypoints', { pai: 'dominio', ex: 'mail.exemplo.com' }),
  T('mx', 'Servidor de e-mail (MX)', 'infra', 'mail', { pai: 'dns', campos: [c('prioridade', 'Prioridade', 'número')] }),
  T('ns', 'Servidor de nomes (NS)', 'infra', 'server', { pai: 'dns' }),
  T('site', 'Site', 'infra', 'app-window', { ex: 'www.exemplo.com', campos: [c('titulo', 'Título'), c('servidor', 'Servidor'), c('ssl', 'Usa HTTPS')] }),
  T('ip', 'Endereço IPv4', 'infra', 'cpu', { ex: '192.0.2.10', campos: [c('interno', 'Interno')] }),
  T('ip6', 'Endereço IPv6', 'infra', 'cpu', { ex: '2001:db8::1' }),
  T('rede', 'Bloco de rede', 'infra', 'network', { ex: '192.0.2.0/24' }),
  T('as', 'Sistema autônomo (AS)', 'infra', 'radio-tower', { ex: 'AS64500', campos: [c('titular', 'Titular')] }),
  T('porta', 'Porta / serviço', 'infra', 'plug', { ex: '192.0.2.10:443', campos: [c('banner', 'Banner')] }),
  T('certificado', 'Certificado TLS', 'infra', 'lock', { campos: [c('emissor', 'Emissor'), c('validade', 'Válido até', 'data'), c('serie', 'Número de série')] }),
  T('tecnologia', 'Tecnologia', 'infra', 'box', { ex: 'nginx' }),
  T('rastreador', 'Código de rastreio', 'infra', 'fingerprint', { ex: 'UA-00000-1' }),

  T('pessoa', 'Pessoa', 'pessoas', 'user', { ex: 'Maria Souza', campos: [c('nascimento', 'Nascimento', 'data'), c('ocupacao', 'Ocupação')] }),
  T('email', 'E-mail', 'pessoas', 'mail', { ex: 'maria@exemplo.com' }),
  T('telefone', 'Telefone', 'pessoas', 'phone', { ex: '+55 31 90000-0000' }),
  T('apelido', 'Nome de usuário', 'pessoas', 'at-sign', { ex: 'mariasouza' }),
  T('perfil', 'Perfil em rede', 'pessoas', 'id-card', { ex: 'github.com/mariasouza', campos: [c('rede', 'Rede'), c('url', 'Endereço', 'url'), c('bio', 'Bio')] }),
  T('documento-id', 'Documento de identidade', 'pessoas', 'fingerprint'),
  T('grupo', 'Grupo de pessoas', 'pessoas', 'users'),

  T('empresa', 'Empresa', 'orgs', 'building-2', { ex: 'Exemplo Ltda.', campos: [c('cnpj', 'CNPJ'), c('situacao', 'Situação'), c('abertura', 'Abertura', 'data')] }),
  T('cnpj', 'CNPJ', 'orgs', 'briefcase', { ex: '00.000.000/0001-91' }),
  T('orgao', 'Órgão público', 'orgs', 'landmark', { pai: 'empresa' }),
  T('atividade', 'Atividade econômica', 'orgs', 'tag'),
  T('processo', 'Processo judicial', 'orgs', 'gavel', { ex: '0000000-00.2024.8.13.0000' }),

  T('local', 'Local', 'lugares', 'map-pin', { ex: 'Belo Horizonte, MG', campos: [c('lat', 'Latitude', 'número'), c('lon', 'Longitude', 'número')] }),
  T('coordenada', 'Coordenada GPS', 'lugares', 'map', { ex: '-19.9191, -43.9386' }),
  T('endereco', 'Endereço', 'lugares', 'house', { pai: 'local' }),
  T('cep', 'CEP', 'lugares', 'mail', { ex: '30130-000' }),
  T('pais', 'País', 'lugares', 'flag', { pai: 'local' }),

  T('conta', 'Conta bancária', 'financas', 'banknote'),
  T('cartao', 'Cartão', 'financas', 'credit-card'),
  T('bitcoin', 'Endereço Bitcoin', 'financas', 'bitcoin', { campos: [c('saldo', 'Saldo (BTC)'), c('transacoes', 'Transações')] }),
  T('transacao', 'Transação', 'financas', 'arrow-left-right', { campos: [c('valor', 'Valor'), c('data', 'Data', 'data')] }),

  T('cve', 'Vulnerabilidade (CVE)', 'ameacas', 'shield-alert', { ex: 'CVE-2021-44228', campos: [c('nota', 'Nota CVSS'), c('descricao', 'Descrição')] }),
  T('malware', 'Malware', 'ameacas', 'bug'),
  T('hash', 'Hash de arquivo', 'ameacas', 'hash', { ex: '44d88612fea8a8f36de82e1278abb02f' }),
  T('vazamento', 'Vazamento de dados', 'ameacas', 'triangle-alert', { campos: [c('data', 'Data', 'data'), c('dados', 'Dados expostos')] }),

  T('dispositivo', 'Dispositivo', 'coisas', 'smartphone'),
  T('veiculo', 'Veículo', 'coisas', 'car', { campos: [c('placa', 'Placa')] }),
  T('wifi', 'Rede Wi-Fi', 'coisas', 'wifi', { campos: [c('bssid', 'BSSID')] }),
  T('aeronave', 'Aeronave', 'coisas', 'plane'),
  T('embarcacao', 'Embarcação', 'coisas', 'ship'),

  T('url', 'Endereço web (URL)', 'conteudo', 'link', { ex: 'https://exemplo.com/pagina', campos: [c('titulo', 'Título')] }),
  T('documento', 'Documento', 'conteudo', 'file-text', { campos: [c('url', 'Endereço', 'url'), c('autor', 'Autor')] }),
  T('imagem', 'Imagem', 'conteudo', 'image', { campos: [c('url', 'Endereço', 'url')] }),
  T('frase', 'Frase / termo', 'conteudo', 'quote'),
  T('evento', 'Evento', 'conteudo', 'calendar', { campos: [c('data', 'Data', 'data')] }),
  T('repositorio', 'Repositório de código', 'conteudo', 'git-branch', { ex: 'usuario/projeto', campos: [c('linguagem', 'Linguagem'), c('url', 'Endereço', 'url')] }),
  T('mensagem', 'Mensagem', 'conteudo', 'message-square'),
];

export const tipos = new Map(EMBUTIDOS.map(t => [t.id, t]));
export const ehEmbutido = id => EMBUTIDOS.some(t => t.id === id);
export function registrarTipos(lista) { for (const t of lista) tipos.set(t.id, { campos: [], grupo: 'meus', icone: 'tag', ...t, meu: true }); }
export function removerTipo(id) { if (!ehEmbutido(id)) tipos.delete(id); else tipos.set(id, EMBUTIDOS.find(t => t.id === id)); }
export const tipo = id => tipos.get(id) || { id, nome: id, grupo: 'meus', icone: 'tag', campos: [] };
export const corTipo = id => { const t = tipo(id); return t.cor || GRUPOS[t.grupo]?.cor || GRUPOS.meus.cor; };

/** O tipo e todos os seus ancestrais: transformações de "dominio" também servem para "dns" e "mx". */
export function linhagem(id) {
  const r = []; let t = tipos.get(id);
  if (!t) return [id];
  while (t && !r.includes(t.id)) { r.push(t.id); t = tipos.get(t.pai); }
  return r;
}
export const campos = id => { const vistos = new Set(); return linhagem(id).flatMap(i => tipo(i).campos).filter(f => !vistos.has(f.id) && vistos.add(f.id)); };

// ---------- reconhecimento ----------
const RE_IP = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const RE_DOM = /^(?=.{4,253}$)(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24}|xn--[a-z0-9-]+)$/i;
const EXT_ARQ = /\.(?:png|jpe?g|gif|svg|webp|pdf|docx?|xlsx?|css|js|json|txt|zip|html?|php)$/i;

export function cnpjValido(v) {
  const d = v.replace(/\D/g, ''); if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const dig = n => { let p = n - 7, s = 0; for (let i = 0; i < n; i++) { s += d[i] * p--; if (p < 2) p = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dig(12) === +d[12] && dig(13) === +d[13];
}
export const formatarCnpj = v => v.replace(/\D/g, '').replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');

/** Descobre o tipo de um texto. Devolve {tipo, valor}. */
export function reconhecer(txt) {
  const v = txt.trim().replace(/^["'<(]+|["'>),;]+$/g, '').replace(/\[\.\]/g, '.').replace(/^hxxp/i, 'http');
  if (/^https?:\/\/\S+$/i.test(v)) return { tipo: 'url', valor: v };
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) return { tipo: 'email', valor: v.toLowerCase() };
  if (RE_IP.test(v)) return { tipo: 'ip', valor: v };
  if (/^[\d.]+\/\d{1,2}$/.test(v) && RE_IP.test(v.split('/')[0])) return { tipo: 'rede', valor: v };
  if (/^(?=.*::|(?:[^:]*:){7})[0-9a-f:]{3,39}$/i.test(v)) return { tipo: 'ip6', valor: v.toLowerCase() };
  if (/^ASN?\s?\d{1,10}$/i.test(v)) return { tipo: 'as', valor: 'AS' + v.replace(/\D/g, '') };
  if (/^CVE-\d{4}-\d{4,}$/i.test(v)) return { tipo: 'cve', valor: v.toUpperCase() };
  if (/^(?:[a-f0-9]{32}|[a-f0-9]{40}|[a-f0-9]{64})$/i.test(v)) return { tipo: 'hash', valor: v.toLowerCase() };
  if (/^(?:bc1[a-z0-9]{25,60}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(v)) return { tipo: 'bitcoin', valor: v };
  if (/^[\d./-]{14,18}$/.test(v) && cnpjValido(v)) return { tipo: 'cnpj', valor: formatarCnpj(v) };
  if (/^\d{5}-\d{3}$/.test(v)) return { tipo: 'cep', valor: v };
  if (/^-?\d{1,2}\.\d+\s*,\s*-?\d{1,3}\.\d+$/.test(v)) return { tipo: 'coordenada', valor: v.replace(/\s*,\s*/, ', ') };
  if (/^\+?[\d\s().-]{8,20}$/.test(v) && v.replace(/\D/g, '').length >= 8 && !/^\d{4}-\d\d-\d\d$/.test(v)) return { tipo: 'telefone', valor: v };
  if (RE_DOM.test(v) && !EXT_ARQ.test(v)) return { tipo: /^www\./i.test(v) ? 'site' : v.split('.').length > 2 && dominioBase(v) !== v.toLowerCase() ? 'dns' : 'dominio', valor: v.toLowerCase() };
  if (/^@\w[\w.-]{1,38}$/.test(v)) return { tipo: 'apelido', valor: v.slice(1) };
  return { tipo: 'frase', valor: txt.trim() };
}

const SEGUNDO_NIVEL = /^(?:com|net|org|gov|edu|mil|co|ac|adv|art|blog|eco|eng|ind|inf|jus|leg|med|mp|tv|app|dev|nom|or|ne|go)$/;
/** exemplo.com.br a partir de mail.x.exemplo.com.br (heurística, sem a lista pública completa de sufixos). */
export function dominioBase(h) {
  const p = h.toLowerCase().replace(/\.$/, '').split('.');
  const n = p.length > 2 && p.at(-1).length === 2 && SEGUNDO_NIVEL.test(p.at(-2)) ? 3 : 2;
  return p.slice(-n).join('.');
}

/** Encontra entidades dentro de um texto corrido. */
export function extrair(texto) {
  const achados = new Map(), t = String(texto).replace(/\[\.\]/g, '.').replace(/hxxp/gi, 'http');
  const pega = (re, filtra = () => true) => { for (const m of t.matchAll(re)) { const r = reconhecer(m[0]); if (filtra(r)) achados.set(r.tipo + '|' + r.valor, r); } };
  pega(/https?:\/\/[^\s"'<>)\]]+[^\s"'<>)\].,;:!?]/gi, r => r.tipo === 'url');
  pega(/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi, r => r.tipo === 'email');
  pega(/\b\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?\b/g, r => r.tipo === 'ip' || r.tipo === 'rede');
  pega(/\bCVE-\d{4}-\d{4,}\b/gi);
  pega(/\bAS\d{2,10}\b/g);
  pega(/\b[a-f0-9]{32,64}\b/gi, r => r.tipo === 'hash');
  pega(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, r => r.tipo === 'cnpj');
  pega(/(?:\+\d{1,3}\s?)?\(?\b\d{2}\)?\s?9?\d{4}[-\s]\d{4}\b/g, r => r.tipo === 'telefone');
  pega(/\bbc1[a-z0-9]{25,60}\b/g, r => r.tipo === 'bitcoin');
  const semUrl = t.replace(/https?:\/\/\S+/gi, ' ').replace(/\S+@\S+/g, ' ');
  for (const m of semUrl.matchAll(/\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}\b/gi)) { const r = reconhecer(m[0]); if (['dominio', 'dns', 'site'].includes(r.tipo)) achados.set(r.tipo + '|' + r.valor, r); }
  return [...achados.values()];
}

// ---------- correspondência com o formato aberto de transformações do Maltego ----------
export const DE_MALTEGO = {
  'maltego.Domain': 'dominio', 'maltego.DNSName': 'dns', 'maltego.MXRecord': 'mx', 'maltego.NSRecord': 'ns', 'maltego.Website': 'site',
  'maltego.IPv4Address': 'ip', 'maltego.IPv6Address': 'ip6', 'maltego.Netblock': 'rede', 'maltego.AS': 'as', 'maltego.Port': 'porta', 'maltego.Service': 'porta',
  'maltego.Person': 'pessoa', 'maltego.EmailAddress': 'email', 'maltego.PhoneNumber': 'telefone', 'maltego.Alias': 'apelido',
  'maltego.Company': 'empresa', 'maltego.Organization': 'empresa', 'maltego.Location': 'local', 'maltego.GPS': 'coordenada', 'maltego.URL': 'url', 'maltego.Document': 'documento',
  'maltego.Image': 'imagem', 'maltego.Phrase': 'frase', 'maltego.Hash': 'hash', 'maltego.Malware': 'malware', 'maltego.CVE': 'cve', 'maltego.Device': 'dispositivo',
  'maltego.BTCAddress': 'bitcoin', 'maltego.X509Certificate': 'certificado', 'maltego.TrackingCode': 'rastreador',
};
export const deMaltego = t => DE_MALTEGO[t] || (tipos.has(t) ? t : 'frase');
export const paraMaltego = id => { for (const i of linhagem(id)) { const e = Object.entries(DE_MALTEGO).find(([, v]) => v === i); if (e) return e[0]; } return 'maltego.Phrase'; };
