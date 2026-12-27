import http.server, json, sys, threading, unittest, urllib.error, urllib.request
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import servidor

class Alvo(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        c = "olá ção".encode("latin-1") if self.path == "/latin" else self.path.encode()
        self.send_response(404 if self.path == "/nada" else 200); self.send_header("Content-Type", "text/html; charset=iso-8859-1"); self.send_header("Content-Length", str(len(c))); self.end_headers(); self.wfile.write(c)

class Testes(unittest.TestCase):
    @classmethod
    def setUpClass(c):
        c.s, c.cod = servidor.criar(0); c.alvo = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Alvo)
        for s in (c.s, c.alvo): threading.Thread(target=s.serve_forever, daemon=True).start()
        c.url = f"http://127.0.0.1:{c.s.server_port}"; c.ua = f"http://127.0.0.1:{c.alvo.server_port}"
    @classmethod
    def tearDownClass(c):
        for s in (c.s, c.alvo): s.shutdown(); s.server_close()
    def api(self, rota, d, cod=None, **cab):
        r = urllib.request.Request(f"{self.url}/api/{rota}", json.dumps(d).encode(), {"X-Novelo": self.cod if cod is None else cod, **cab})
        try:
            with urllib.request.urlopen(r) as x: return x.status, json.load(x)
        except urllib.error.HTTPError as e:
            with e: return e.code, json.load(e)
    def pagina(self, p, **cab):
        try:
            with urllib.request.urlopen(urllib.request.Request(self.url + p, headers=cab)) as x: return x.status, x.read()
        except urllib.error.HTTPError as e:
            with e: return e.code, b""
    def test_acesso(self):
        self.assertEqual(self.api("estado", {}, "")[0], 401); self.assertEqual(self.api("estado", {}, "errado")[0], 401)
        self.assertEqual(self.api("estado", {}, Host="malicioso.example")[0], 403); self.assertEqual(self.api("estado", {})[0], 200)
    def test_arquivos(self):
        self.assertEqual(self.pagina("/")[0], 200); self.assertEqual(self.pagina("/js/app.js")[0], 200)
        for p in ("/servidor.py", "/scripts/locais.json", "/js/../servidor.py", "/js/%2e%2e/servidor.py", "/../index.html", "/js"): self.assertEqual(self.pagina(p)[0], 404, p)
        self.assertEqual(self.pagina("/", Host="malicioso.example")[0], 403)
    def test_buscar(self):
        c, r = self.api("buscar", {"url": self.ua + "/latin"}); self.assertEqual((c, r["corpo"]), (200, "olá ção"))
        self.assertEqual(self.api("buscar", {"url": self.ua + "/nada"})[1]["status"], 404)
        self.assertEqual(self.api("buscar", {"url": self.ua + "/ação x?q=é&a=%20"})[1]["corpo"], "/a%C3%A7%C3%A3o%20x?q=%C3%A9&a=%20")
        self.assertIn("base64", self.api("buscar", {"url": self.ua, "binario": True})[1]); self.assertEqual(self.api("buscar", {"url": "file:///etc/passwd"})[0], 400)
        self.assertEqual(self.api("buscar", {"url": "http://127.0.0.1:1/"})[0], 502)
    def test_portas(self):
        p = self.alvo.server_port; self.assertEqual([x["porta"] for x in self.api("portas", {"host": "127.0.0.1", "portas": [1, p]})[1]["abertas"]], [p])
    def test_scripts(self):
        ids = {s["id"] for s in self.api("estado", {})[1]["scripts"]}; self.assertLessEqual({"exemplo_variacoes", "exemplo_maltego"}, ids)
        c, r = self.api("executar", {"id": "exemplo_variacoes", "entidade": {"tipo": "pessoa", "valor": "José da Silva"}, "limite": 3}); self.assertEqual((c, len(r["entidades"]), r["entidades"][0]["valor"]), (200, 3, "josesilva"))
        c, r = self.api("executar", {"id": "exemplo_maltego", "entidade": {"valor": "a.b.com"}}); self.assertEqual(r["entidades"][0]["valor"], "b.com"); self.assertEqual(r["entidades"][0]["tipoMaltego"], "maltego.Domain"); self.assertEqual(r["entidades"][0]["rotulo"], "domínio acima")
        self.assertEqual(self.api("executar", {"id": "../x"})[0], 404)
    def test_xml_com_entidade_recusado(self):
        with self.assertRaises(servidor.Erro): servidor._xml('<!DOCTYPE a [<!ENTITY x "y">]><MaltegoMessage/>')
    def test_sala(self):
        n = lambda i: {"id": i, "tipo": "ip", "valor": i}
        self.assertTrue(self.api("sala", {"sala": "caso1", "publicar": {"tipo": "abrir", "nome": "Caso", "quem": "a"}})[1]["vazia"])
        s = self.api("sala", {"sala": "caso1", "publicar": {"tipo": "mudancas", "quem": "a", "lista": [["n", "1", n("1")], ["n", "2", n("2")]]}})[1]["seq"]
        self.assertEqual(len(self.api("sala", {"sala": "caso1", "desde": -1, "quem": "b"})[1]["estado"]["nos"]), 2)
        r = {}; t = threading.Thread(target=lambda: r.update(self.api("sala", {"sala": "caso1", "desde": s, "quem": "b"})[1])); t.start()
        self.api("sala", {"sala": "caso1", "publicar": {"tipo": "mudancas", "quem": "a", "lista": [["n", "1", None]]}}); t.join(5)
        self.assertEqual(r["eventos"][0]["lista"], [["n", "1", None]]); self.assertEqual(self.api("sala", {"sala": "x"})[0], 400)

if __name__ == "__main__": unittest.main()
