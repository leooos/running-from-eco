# Rin, a Mensageira

Jogo endless runner side-scrolling em Canvas 2D puro. Rin é uma mensageira que corre entre cidades muradas para entregar sua carta antes que a Maré Sombria engula tudo pelo caminho. Colete orbes, supere obstáculos e faça quase-acertos para acumular **Eco** — a energia espiritual usada para ativar poderes durante a corrida (Explosão, Motor, Motor forte, Infinito, Fúria, Raio e Visão).

## Estrutura dos arquivos do jogo

O jogo usa Canvas 2D puro e scripts clássicos carregados em ordem, sem bundler nem engine externa:

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Casca HTML, elemento `<canvas>`, CSS básico e carga ordenada dos scripts |
| `js/config.js` | Constantes da resolução lógica (`960×400`), física, passo fixo (`1/120 s`) e tabela `BAL` |
| `js/powers.js` | Definição dos poderes (`POWERS`), ativação (`usePower`) e estado de disponibilidade (`pronto`, `livre`) |
| `js/input.js` | Teclado, botões de toque em L (`BTNS`), pointer events e pausa por visibilidade da aba |
| `js/logic.js` | Estado da partida (`state`), `reset`, utilitários, spawn, colisões, efeitos temporários, desvio automático e `update` |
| `js/render.js` | Desenho do cenário, Rin, obstáculos, efeitos, HUD, botões de toque e telas (`draw`) |
| `js/main.js` | Inicialização do canvas, `resize`, loop de passo fixo e registro do service worker |
| `manifest.webmanifest` | Configuração do PWA (tela cheia, paisagem, nome e ícone) |
| `sw.js` | Service worker cache-first para funcionamento offline |
| `icon.svg` | Ícone do PWA |

## Como rodar localmente

Na raiz do repositório, inicie um servidor HTTP local:

```bash
python3 -m http.server 8000
```

Depois abra [http://localhost:8000](http://localhost:8000) no navegador.

> Abrir o `index.html` diretamente via `file://` permite jogar no desktop, mas impede o registro do service worker e a instalação como PWA.

## Instalação como PWA (Redmi Pad 2 / Android)

Para instalar como aplicativo no Redmi Pad 2 (ou em outro dispositivo Android):

1. Publique o repositório em um endereço **HTTPS** (por exemplo, via GitHub Pages em `https://leooos.github.io/running-from-eco/`).
2. Abra o endereço no **Chrome** do tablet.
3. Toque no menu **⋮** e selecione **"Instalar app"**.

O jogo abre em tela cheia no modo paisagem e funciona offline após o primeiro carregamento.

## Aviso importante sobre o cache do PWA (`sw.js`)

O service worker (`sw.js`) usa estratégia **cache-first**: ele responde direto do cache local e só busca na rede quando o recurso não está cacheado.

- **A cada nova versão**, altere o nome do cache `C` em `sw.js` (por exemplo, de `rin-v4` para `rin-v5`, `rin-v6`, e assim por diante). Sem essa mudança, o navegador e o tablet continuarão carregando a versão antiga do jogo.
- **Sempre que adicionar novos arquivos** (scripts, estilos, sprites, áudio etc.), inclua todos os caminhos no array `A` dentro de `sw.js` para que fiquem disponíveis offline.
