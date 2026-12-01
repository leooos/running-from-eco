# Rin, a Mensageira

Jogo endless runner side-scrolling em Canvas 2D puro. Rin é uma mensageira que corre entre cidades muradas para entregar sua carta antes que a Maré Sombria engula tudo pelo caminho. Colete orbes, supere obstáculos e faça quase-acertos para acumular **Eco** — a energia espiritual usada para ativar poderes durante a corrida (Estrondo, Turbina, Turbina forte, Prancha d'Água, Cúpula do Instante, Oito Brasas, Passo-Relâmpago e Vigília de Ferro).

## Estrutura dos arquivos do jogo

O jogo usa Canvas 2D puro e scripts clássicos carregados em ordem, sem bundler nem engine externa:

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Casca HTML, elemento `<canvas>`, CSS básico e carga ordenada dos scripts |
| `js/config.js` | Constantes da resolução lógica (`960×400`), física, passo fixo (`1/120 s`) e tabela `BAL` |
| `js/audio.js` | Música de fundo, stingers e SFX originais em WebAudio puro, fallback de autoplay, pausa e controle de mute (`rin_muted`) |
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

## Testes automatizados

O repositório inclui uma suíte em Playwright que sobe automaticamente um servidor HTTP local em `http://localhost:8000` (`tests/server.js`) e valida o jogo sem depender de `file://`. Qualquer erro de console ou exceção na página faz o teste falhar.

Na primeira vez, instale as dependências de desenvolvimento (Node 18+):

```bash
npm install
```

Para rodar toda a suíte:

```bash
npm test
```

> Os testes usam o Google Chrome instalado no sistema quando disponível ou o Chromium do Playwright (`npx playwright install chromium`). Você também pode informar um executável específico com `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

Atalhos por grupo de teste:

- `npm run test:smoke` — carregamento via HTTP, globais em `window`, física de pulo/abaixar, Estrondo, Turbina, Turbina forte, Cúpula do Instante, pausa (`P`/`Esc`/`visibilitychange`), atalhos de teclado, dano/invulnerabilidade e persistência do recorde (`rin_best`) após recarregar.
- `npm run test:v3` — 24 casos da v3: Oito Brasas e destrave da vida em 1% (por 3 orbes e por 20 s), Passo-Relâmpago (chão, voador, velocidade máxima e colisão forçada sem dano), Vigília de Ferro (1 atravessar e expiração), engasgo bloqueando todos os poderes, toque nos 6 botões em L, zonas de toque/multitouch e partida sem input até o game over.
- `npm run test:dash-agua` — 9 casos da Prancha d'Água (`prancha_dagua`): custo/duração, passagem sem dano sobre buracos e espinhos, dano sem o poder, bloqueio pelo engasgo da Turbina forte, teclado (`D`/`N`), toque no 7º botão em L preservando a zona de abaixar e geração via `spawn`.
- `npm run test:cupula-instante` — casos da Cúpula do Instante (`cupula_instante`): medição de distância percorrida por obstáculos com e sem o efeito, desaceleração do mundo e de orbes, escudo de 4 s preservado, volta suave sem teleporte ao terminar e compatibilidade com outros multiplicadores.
- `npm run test:audio` — áudio WebAudio sintetizado, fallback de autoplay com `AudioContext` suspenso, persistência de mute (`rin_muted`) após recarregar, tecla `M`, botão na HUD sem alterar os 7 botões de poder, pausa/retomada de áudio e SFX/stingers sem erros no console.
- `npm run test:soak` — teste de estabilidade (soak) do Passo-Relâmpago em velocidade máxima por 75 s simulados.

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
