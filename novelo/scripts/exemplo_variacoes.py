# novelo: {"nome": "Variações de nome de usuário (exemplo)", "entrada": ["pessoa"], "descricao": "Monta combinações comuns a partir do nome. Não consulta a internet.", "params": [{"id": "sufixo", "nome": "Sufixo opcional", "padrao": ""}]}
"""Modelo para as suas transformações: lê JSON da entrada padrão e escreve JSON na saída.

Entrada: {"entidade": {"tipo", "valor", "props"}, "params": {...}, "limite": 50}
Saída:   [{"tipo": "apelido", "valor": "...", "props": {}, "rotulo": "...", "notas": ""}]
"""
import json, sys, unicodedata

pedido = json.load(sys.stdin)
nome = unicodedata.normalize("NFKD", pedido["entidade"]["valor"]).encode("ascii", "ignore").decode().lower().split()
suf = pedido["params"].get("sufixo", "")
saida = []
if len(nome) > 1:
    a, z = nome[0], nome[-1]
    for v in dict.fromkeys([a + z, f"{a}.{z}", f"{a}_{z}", a[0] + z, a + z[0], z + a]):
        saida.append({"tipo": "apelido", "valor": v + suf, "rotulo": "possível usuário"})
json.dump(saida[: pedido["limite"]], sys.stdout)
