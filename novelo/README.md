# Novelo

Investigação por vínculos, aberta e em português. Você começa com uma pista (domínio, e-mail, CNPJ, usuário, imagem) e segue os fios: cada transformação consulta uma fonte e acrescenta ao grafo o que encontrou.

Projeto independente, sem ligação com Maltego ou TinEye. Código, visual e nome são próprios. Licença MIT.

## Usar

**Completo (recomendado).** Só precisa do Python 3.9 ou mais novo, sem instalar nada:

    python3 servidor.py

**Só no navegador.** Publique a pasta em qualquer hospedagem estática. Funcionam as fontes que aceitam pedidos do navegador. WHOIS, certificados, visita a sites, scripts, vigias e salas pedem o servidor local.

## O que faz

| Área | Recursos |
| --- | --- |
| Grafo | 50 tipos de entidade com herança, tipos próprios, vínculos com rótulo, cor e traço, notas, marcas, peso, anexos, desfazer e refazer |
| Transformações | 76 embutidas, limite de resultados, favoritos, execução por grupo, cancelamento, registro |
| Suas transformações | Criadas na interface (HTTP + JSON ou regex), scripts em Python e scripts locais no formato XML do Maltego |
| Máquinas | 6 prontas e uma linguagem simples para criar outras, com filtros, perguntas e repetição |
| Leitura do grafo | 4 layouts, etiquetas ou bolhas, tamanho por influência ou intermediação, cor por comunidade, coleções automáticas, caminho entre entidades, minimapa, lista |
| Imagens | Acervo indexado que acha recortes, giros, espelhamento e retoques; comparação, ordenação, filtro por domínio, busca por cor, EXIF e vigias |
| Arquivos | Importa CSV, XLSX, GraphML, .mtgx e texto colado. Exporta .novelo (com ou sem senha), PNG, CSV, GraphML e relatório |
| Equipe | Sala com edição simultânea, presença e conversa |

## Limites que vale conhecer

- A busca de imagens compara com o **seu acervo**. Para a web inteira, o Novelo abre TinEye, Google Lens, Yandex ou Bing, ou usa a API paga do TinEye com a sua chave.
- As vigias só rodam enquanto a página está aberta e o servidor local ligado.
- Na sala, se duas pessoas mudam a mesma entidade ao mesmo tempo, vale a última mudança.
- `--lan` não criptografa o tráfego, e quem tem o código de acesso pode rodar os scripts da sua máquina. Use só com gente de confiança, de preferência por VPN.

## Privacidade

Os grafos e as chaves ficam no navegador. Rodar uma transformação envia o valor da entidade aos endereços mostrados em **Fontes**, onde cada uma pode ser desligada. As da fonte "Acesso direto ao alvo" visitam o próprio investigado, que pode ver o acesso.

Use com base legal e autorização. Dados pessoais estão sujeitos à LGPD.

## Criar um script

Salve em `scripts/` um arquivo `.py` com esta linha no início e clique em **Fontes > Scripts locais > Recarregar**:

    # novelo: {"nome": "Minha busca", "entrada": ["dominio"]}

Ele recebe JSON pela entrada padrão e devolve uma lista de entidades. Veja `scripts/exemplo_variacoes.py`. Para scripts no formato do Maltego, registre o comando em `scripts/locais.json`.

## Testes

    npm test                       # núcleo, imagens e servidor
    node testes/navegador.cjs      # percurso completo (precisa do Playwright)

## Créditos

Ícones [Lucide](https://lucide.dev) (ISC). Fontes Archivo e Martian Mono (OFL). Licenças em `licencas/`.
