#!/usr/bin/env python3
"""Servidor local do Novelo. Só usa a biblioteca padrão do Python (3.9 ou mais novo).

    python3 servidor.py              abre em http://127.0.0.1:8420
    python3 servidor.py --lan        aceita colegas da mesma rede (sem criptografia: use VPN se precisar)

Ele serve a interface e faz o que o navegador não consegue: consultas a APIs sem CORS, WHOIS, leitura de
certificados, teste de portas, scripts seus em Python (ou no formato local do Maltego) e salas de equipe.
Toda chamada a /api exige o código de acesso mostrado ao iniciar.
"""
import argparse, base64, hmac, json, mimetypes, os, re, secrets, socket, ssl, subprocess, sys, threading, time
import urllib.error, urllib.parse, urllib.request, webbrowser
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
SCRIPTS = RAIZ / "scripts"
LIMITE_CORPO = 80 * 1024 * 1024
LIMITE_BUSCA = 25 * 1024 * 1024
PUBLICO = {"index.html", "css", "js", "fontes", "licencas", "LICENSE", "README.md"}


class Erro(Exception):
    def __init__(self, msg, codigo=400):
        super().__init__(msg)
        self.codigo = codigo


# ---------------------------------------------------------------- rede
def buscar(p):
    url = str(p.get("url", ""))
    if urllib.parse.urlsplit(url).scheme not in ("http", "https"):
        raise Erro("Só endereços http e https são aceitos.")
    # caracteres fora do ASCII no caminho são codificados; o host vira punycode
    u = urllib.parse.urlsplit(url)
    host = (u.hostname or "").encode("idna").decode() if u.hostname and not u.hostname.isascii() else (u.hostname or "")
    if ":" in host:
        host = f"[{host}]"
    url = urllib.parse.urlunsplit((u.scheme, host + (f":{u.port}" if u.port else ""), urllib.parse.quote(u.path, safe="/%:@!$&'()*+,;=~-._"),
                                   urllib.parse.quote(u.query, safe="=&%/:?@!$'()*+,;~-._[]"), ""))
    corpo = p.get("corpo")
    req = urllib.request.Request(url, data=corpo.encode() if isinstance(corpo, str) else None, method=p.get("metodo") or None,
                                 headers={"User-Agent": "Novelo/1.0", "Accept": "*/*", **{str(k): str(v) for k, v in (p.get("cabecalhos") or {}).items()}})
    try:
        r = urllib.request.urlopen(req, timeout=min(60, float(p.get("tempo", 30))))
    except urllib.error.HTTPError as e:
        r = e
    except (urllib.error.URLError, OSError, ValueError) as e:
        raise Erro(f"Não consegui acessar {host}: {getattr(e, 'reason', e)}", 502)
    with r:
        dados = r.read(LIMITE_BUSCA + 1)
        if len(dados) > LIMITE_BUSCA:
            raise Erro("Resposta grande demais (mais de 25 MB).", 502)
        tipo = r.headers.get("Content-Type", "")
        saida = {"status": r.status, "url": r.geturl(), "cabecalhos": {k.lower(): v for k, v in r.headers.items()}}
        if p.get("binario"):
            saida["base64"] = base64.b64encode(dados).decode()
        else:
            m = re.search(r"charset=[\"']?([\w-]+)", tipo, re.I) or re.search(rb"<meta[^>]+charset=[\"']?([\w-]+)", dados[:2048], re.I)
            cs = m.group(1) if m else "utf-8"
            cs = cs.decode() if isinstance(cs, bytes) else cs
            try:
                saida["corpo"] = dados.decode(cs, "replace")
            except LookupError:
                saida["corpo"] = dados.decode("utf-8", "replace")
        return saida


def _perguntar_whois(servidor, consulta):
    with socket.create_connection((servidor, 43), timeout=12) as s:
        s.sendall(consulta.encode("idna" if not consulta.isascii() else "ascii") + b"\r\n")
        partes, total = [], 0
        while total < 512 * 1024:
            b = s.recv(8192)
            if not b:
                break
            partes.append(b)
            total += len(b)
    return b"".join(partes).decode("utf-8", "replace")


def whois(p):
    q = str(p.get("consulta", "")).strip().lower()
    if not re.fullmatch(r"[\w.:-]{2,253}", q):
        raise Erro("Consulta WHOIS inválida.")
    try:
        texto = _perguntar_whois("whois.iana.org", q)
        servidor = "whois.iana.org"
        for _ in range(2):
            m = re.search(r"^\s*(?:refer|whois|registrar whois server|whois server):\s*(?:r?whois://)?([\w.-]+\.\w+)", texto, re.I | re.M)
            if not m or m.group(1).lower() == servidor:
                break
            servidor = m.group(1).lower()
            texto = _perguntar_whois(servidor, q) or texto
    except OSError as e:
        raise Erro(f"WHOIS falhou: {e}", 502)
    return {"servidor": servidor, "texto": texto}


def dns_reverso(p):
    try:
        return {"nomes": [socket.gethostbyaddr(str(p["ip"]))[0]]}
    except OSError:
        return {"nomes": []}


def certificado(p):
    host, porta = str(p["host"]), int(p.get("porta", 443))
    def ler(verifica):
        ctx = ssl.create_default_context()
        if not verifica:
            ctx.check_hostname, ctx.verify_mode = False, ssl.CERT_NONE
        with socket.create_connection((host, porta), timeout=12) as s, ctx.wrap_socket(s, server_hostname=host) as t:
            return t.getpeercert(), t.getpeercert(True), t.version()
    try:
        info, der, versao = ler(True)
        valido, motivo = True, ""
    except ssl.SSLCertVerificationError as e:
        # certificado inválido também é informação: lê sem verificar, só para mostrar
        valido, motivo = False, e.verify_message
        try:
            _, der, versao = ler(False)
        except OSError as e2:
            raise Erro(f"Sem TLS em {host}:{porta}: {e2}", 502)
        info = _decodificar(der)
    except OSError as e:
        raise Erro(f"Sem TLS em {host}:{porta}: {e}", 502)
    import hashlib
    nome = lambda campo: {k: v for r in info.get(campo, ()) for k, v in r}
    return {"valido": valido, "motivo": motivo, "versao": versao, "sha256": hashlib.sha256(der).hexdigest(), "assunto": nome("subject"), "emissor": nome("issuer"),
            "nomes": [v for t, v in info.get("subjectAltName", ()) if t == "DNS"], "de": info.get("notBefore"), "ate": info.get("notAfter"), "serie": info.get("serialNumber")}


def _decodificar(der):
    import tempfile
    f = tempfile.NamedTemporaryFile("w", suffix=".pem", delete=False)
    try:
        with f:
            f.write(ssl.DER_cert_to_PEM_cert(der))
        return ssl._ssl._test_decode_cert(f.name)
    except Exception:
        return {}
    finally:
        os.unlink(f.name)


def portas(p):
    host = str(p["host"])
    lista = [int(x) for x in p.get("portas", [])][:200]
    def testar(n):
        try:
            with socket.create_connection((host, n), timeout=3) as s:
                s.settimeout(1.5)
                try:
                    b = s.recv(200).decode("utf-8", "replace").strip()
                except OSError:
                    b = ""
                return {"porta": n, "banner": b}
        except OSError:
            return None
    with ThreadPoolExecutor(20) as ex:
        return {"abertas": [r for r in ex.map(testar, lista) if r]}


# ---------------------------------------------------------------- scripts do usuário
def _cabecalho(arq):
    """Lê '# novelo: {json}' nas primeiras linhas de um script."""
    try:
        for linha in arq.read_text("utf-8", "replace").splitlines()[:15]:
            m = re.match(r"\s*#\s*novelo:\s*(\{.*\})\s*$", linha)
            if m:
                return json.loads(m.group(1))
    except (OSError, ValueError) as e:
        print(f"  aviso: {arq.name}: {e}", file=sys.stderr)
    return None


def scripts():
    r = {}
    if SCRIPTS.is_dir():
        for arq in sorted(SCRIPTS.glob("*.py")):
            c = _cabecalho(arq)
            if c:
                r[arq.stem] = {"id": arq.stem, "nome": c.get("nome", arq.stem), "entrada": c.get("entrada", ["*"]), "descricao": c.get("descricao", ""),
                               "params": c.get("params", []), "formato": "json", "comando": [sys.executable, str(arq)], "pasta": str(SCRIPTS)}
        cfg = SCRIPTS / "locais.json"
        if cfg.exists():
            try:
                for t in json.loads(cfg.read_text("utf-8")):
                    r[t["id"]] = {"params": [], "descricao": "", "entrada": ["*"], "formato": "maltego", "pasta": str(SCRIPTS), **t}
            except (ValueError, KeyError, TypeError) as e:
                print(f"  aviso: locais.json: {e}", file=sys.stderr)
    return r


def _xml(texto):
    """Interpreta a resposta XML das transformações locais no formato do Maltego."""
    if "<!DOCTYPE" in texto or "<!ENTITY" in texto:
        raise Erro("XML com DTD não é aceito.", 502)
    ini = texto.find("<MaltegoMessage")
    try:
        raiz = ET.fromstring(texto[ini:] if ini >= 0 else texto)
    except ET.ParseError as e:
        raise Erro(f"O script não devolveu XML válido: {e}", 502)
    ents = []
    for e in raiz.iter("Entity"):
        props, rot, nota = {}, "", ""
        for f in e.iter("Field"):
            n, v = f.get("Name", ""), (f.text or "").strip()
            if n == "link#maltego.link.label":
                rot = v
            elif n == "notes#":
                nota = v
            elif not n.startswith("link#"):
                props[n] = v
        ents.append({"tipoMaltego": e.get("Type", ""), "valor": (e.findtext("Value") or "").strip(), "props": props, "rotulo": rot, "notas": nota, "peso": int(e.findtext("Weight") or 0)})
    erros = [x.text or "" for x in raiz.iter("Exception")]
    if erros:
        raise Erro("; ".join(erros), 502)
    return {"entidades": ents, "mensagens": [x.text or "" for x in raiz.iter("UIMessage")]}


def executar(p):
    t = scripts().get(str(p.get("id", "")))
    if not t:
        raise Erro("Script não encontrado.", 404)
    cmd = [str(x) for x in t["comando"]]
    ent = p.get("entidade") or {}
    if t["formato"] == "maltego":
        esc = lambda v: str(v).replace("\\", "\\\\").replace("#", "\\#").replace("=", "\\=")
        cmd += [str(ent.get("valor", "")), "#".join(f"{esc(k)}={esc(v)}" for k, v in (ent.get("props") or {}).items())]
        entrada = None
    else:
        entrada = json.dumps({"entidade": ent, "params": p.get("params") or {}, "limite": p.get("limite", 50)}, ensure_ascii=False)
    try:
        r = subprocess.run(cmd, input=entrada, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=float(t.get("tempo", 120)), cwd=t["pasta"], env={**os.environ, "PYTHONIOENCODING": "utf-8"})
    except subprocess.TimeoutExpired:
        raise Erro("O script passou do tempo limite.", 504)
    except OSError as e:
        raise Erro(f"Não consegui iniciar o script: {e}", 502)
    if r.returncode:
        raise Erro((r.stderr.strip() or f"O script terminou com erro {r.returncode}")[-600:], 502)
    if t["formato"] == "maltego":
        return _xml(r.stdout)
    try:
        d = json.loads(r.stdout)
        return {"entidades": d if isinstance(d, list) else d.get("entidades", []), "mensagens": [] if isinstance(d, list) else d.get("mensagens", [])}
    except ValueError:
        raise Erro("O script não devolveu JSON válido: " + r.stdout[:200], 502)


# ---------------------------------------------------------------- salas de equipe
class Sala:
    """Guarda o estado atual do grafo e uma fila de eventos. Em conflito vale a última mudança recebida."""
    def __init__(self):
        self.cond = threading.Condition()
        self.n, self.e, self.nome = {}, {}, "Grafo da equipe"
        self.eventos, self.seq, self.gente = [], 0, {}

    def publicar(self, ev):
        with self.cond:
            if ev.get("tipo") == "mudancas":
                for m, i, depois in ev["lista"]:
                    alvo = self.n if m == "n" else self.e
                    if depois is None:
                        alvo.pop(i, None)
                    else:
                        alvo[i] = depois
            elif ev.get("tipo") == "presenca":
                self.gente[ev["quem"]] = {"nome": str(ev.get("nome", ""))[:40], "sel": ev.get("sel", [])[:200], "visto": time.time()}
            self.seq += 1
            self.eventos.append({**ev, "seq": self.seq})
            del self.eventos[:-3000]
            self.cond.notify_all()
            return self.seq

    def esperar(self, desde, quem, tempo=25):
        with self.cond:
            if quem in self.gente:
                self.gente[quem]["visto"] = time.time()
            if desde < 0 or (self.eventos and desde < self.eventos[0]["seq"] - 1):
                return {"estado": {"nome": self.nome, "nos": list(self.n.values()), "elos": list(self.e.values())}, "seq": self.seq, "gente": self._vivos()}
            self.cond.wait_for(lambda: self.seq > desde, timeout=tempo)
            return {"eventos": [e for e in self.eventos if e["seq"] > desde and e.get("quem") != quem], "seq": self.seq, "gente": self._vivos()}

    def _vivos(self):
        lim = time.time() - 70
        self.gente = {k: v for k, v in self.gente.items() if v["visto"] > lim}
        return self.gente


SALAS, TRAVA = {}, threading.Lock()


def sala(p):
    ident = str(p.get("sala", ""))
    if not re.fullmatch(r"[\w-]{3,40}", ident):
        raise Erro("O nome da sala precisa ter de 3 a 40 letras, números, _ ou -.")
    with TRAVA:
        s = SALAS.setdefault(ident, Sala())
    if "publicar" in p:
        ev = p["publicar"]
        if ev.get("tipo") == "abrir":
            with s.cond:
                if s.seq == 0:
                    s.nome = str(ev.get("nome", s.nome))[:120]
            return {"seq": s.seq, "vazia": not s.n}
        return {"seq": s.publicar(ev)}
    return s.esperar(int(p.get("desde", -1)), str(p.get("quem", "")))


ROTAS = {"buscar": buscar, "whois": whois, "reverso": dns_reverso, "certificado": certificado, "portas": portas, "executar": executar, "sala": sala,
         "estado": lambda p: {"versao": 1, "scripts": [{k: t.get(k) for k in ("id", "nome", "entrada", "descricao", "params")} for t in scripts().values()]}}


# ---------------------------------------------------------------- HTTP
class Pedido(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    codigo, lan = "", False

    def log_message(self, *a):
        pass

    def _host_ok(self):
        # evita que um site malicioso alcance o servidor apontando um domínio dele para 127.0.0.1
        h = (self.headers.get("Host") or "").rsplit(":", 1)[0].strip("[]")
        return h in ("127.0.0.1", "localhost", "::1") or (self.lan and re.fullmatch(r"[\d.]+|[\w-]+(?:\.local)?", h))

    def _enviar(self, codigo, corpo, tipo="application/json; charset=utf-8"):
        self.send_response(codigo)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(corpo)

    def do_GET(self):
        if not self._host_ok():
            return self._enviar(403, b'{"erro":"host recusado"}')
        rel = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path).lstrip("/") or "index.html"
        arq = (RAIZ / rel).resolve()
        if RAIZ not in arq.parents or arq.relative_to(RAIZ).parts[0] not in PUBLICO or not arq.is_file():
            return self._enviar(404, b"nao encontrado", "text/plain")
        tipo = {".js": "text/javascript", ".woff2": "font/woff2", ".md": "text/plain"}.get(arq.suffix) or mimetypes.guess_type(arq.name)[0] or "text/plain"
        self._enviar(200, arq.read_bytes(), tipo + ("; charset=utf-8" if tipo.startswith("text/") else ""))

    do_HEAD = do_GET

    def do_POST(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = -1
        if not 0 <= n <= LIMITE_CORPO:
            self.close_connection = True
            return self._enviar(413, b'{"erro":"pedido grande demais"}')
        corpo = self.rfile.read(n)
        if not self._host_ok():
            return self._enviar(403, b'{"erro":"host recusado"}')
        if not hmac.compare_digest((self.headers.get("X-Novelo") or "").encode(), self.codigo.encode()):
            return self._enviar(401, json.dumps({"erro": "Código de acesso ausente ou errado."}).encode())
        rota = ROTAS.get(urllib.parse.urlsplit(self.path).path.removeprefix("/api/"))
        if not rota:
            return self._enviar(404, b'{"erro":"rota desconhecida"}')
        try:
            r, cod = rota(json.loads(corpo or b"{}")), 200
        except Erro as e:
            r, cod = {"erro": str(e)}, e.codigo
        except (ValueError, KeyError, TypeError, AttributeError) as e:
            r, cod = {"erro": f"Pedido inválido: {e}"}, 400
        except Exception as e:
            r, cod = {"erro": f"Erro interno: {type(e).__name__}: {e}"}, 500
        try:
            self._enviar(cod, json.dumps(r, ensure_ascii=False).encode())
        except (BrokenPipeError, ConnectionResetError):
            pass


def criar(porta=8420, lan=False, codigo=None):
    classe = type("Pedido", (Pedido,), {"codigo": codigo or secrets.token_urlsafe(18), "lan": lan})
    s = ThreadingHTTPServer(("0.0.0.0" if lan else "127.0.0.1", porta), classe)
    s.daemon_threads = True
    return s, classe.codigo


def main():
    a = argparse.ArgumentParser(description="Servidor local do Novelo")
    a.add_argument("--porta", type=int, default=8420)
    a.add_argument("--lan", action="store_true", help="aceita outras máquinas da rede")
    a.add_argument("--codigo", help="fixa o código de acesso (senão é sorteado)")
    a.add_argument("--sem-navegador", action="store_true")
    o = a.parse_args()
    try:
        s, cod = criar(o.porta, o.lan, o.codigo)
    except OSError as e:
        sys.exit(f"Não consegui usar a porta {o.porta}: {e}\nTente: python3 servidor.py --porta 8421")
    url = f"http://127.0.0.1:{o.porta}/#acesso={cod}"
    print(f"\n  Novelo no ar. Abra:\n  {url}\n")
    if o.lan:
        print("  Modo rede: troque 127.0.0.1 pelo IP desta máquina e passe o endereço completo aos colegas.\n  Quem tiver o código pode rodar os scripts desta máquina, e o tráfego não é criptografado.\n")
    print("  Ctrl+C encerra.")
    if not o.sem_navegador:
        threading.Timer(.5, webbrowser.open, (url,)).start()
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        print("\n  Encerrado.")


if __name__ == "__main__":
    main()
