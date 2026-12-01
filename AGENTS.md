# AGENTS.md — Rin, a Mensageira

Contexto e convenções para o agente do Cursor que vai continuar o desenvolvimento deste endless runner. Leia também `BACKLOG.md` antes de criar o board ou alterar o código.

## O que é o projeto

Jogo side-scrolling infinito, no estilo do dinossauro do Chrome offline. A protagonista é Rin, uma mensageira que corre entre cidades muradas para entregar uma carta antes que a Maré Sombria (uma névoa com colossos) engula tudo. O mundo funciona com Eco, uma energia espiritual. Coletar orbes, passar obstáculos e quase-acertos enchem a barra de Eco, gasta para ativar poderes.

Plataformas: primeiro no navegador (já existe um PWA), depois no tablet Redmi Pad 2 (Android, tela de 90 Hz). Controles por teclado e toque.

Documentação viva (história, poderes, balanceamento, roadmap):

https://cursor.com/canvas/store-e0aa367b-dbe2-45f0-bcf1-3e97e37f38cb/347a7e38-9dd4-411b-8ed1-210e285294a2

Essa página é a fonte de verdade do projeto. **Não atualize a página de documentação sem a aprovação explícita do Leonardo.** Mostre a proposta a ele primeiro.

Outros bots do projeto (ainda no Grok Bot, não neste repositório):

- Roteirista: história, mundo, chefões e textos.
- Designer de Personagens: visual da Rin, dos colossos, dos obstáculos e dos efeitos.
- Desenvolvedor do Jogo: o trabalho deste bot está neste pacote e passa a viver no Cursor.

## Estado atual (30 de novembro de 2026, America/Sao_Paulo)

O protótipo **v3** está em `game/` deste pacote. Ele é jogável: pulo, abaixar, obstáculos (chão e voadores), pontuação, recorde (`localStorage` chave `rin_best`), game over, barra de Eco, sistema de vida e 6 poderes (Explosão, Motor / Motor forte, Infinito, Fúria, Raio, Visão). Há 6 botões de toque em L no canto inferior direito.

O que ainda falta (detalhado no `BACKLOG.md`):

- Dash d'água (último poder da versão 1).
- Infinito ainda não freia os obstáculos ao redor (hoje só absorve colisões com o escudo).
- Colossos (chefões da Maré, cada um vulnerável a um poder específico).
- Sprites e arte originais (vem do Designer; enquanto isso o visual é retângulos e efeitos desenhados no canvas).
- Áudio.
- Ajustes de controles e sensação no Redmi Pad 2.
- Empacotamento Android (TWA ou Capacitor).

## O que já existe no GitHub (somente leitura, conferido em 30/11/2026)

Não existe repositório chamado `runner` nem `rin-runner` na conta GitHub conectada (`leooos`).

O repositório do jogo, com GitHub Pages ligado, é:

- https://github.com/leooos/running-from-eco
- Pages: https://leooos.github.io/running-from-eco/
- Branch padrão: `main`
- Arquivos na raiz: `index.html`, `manifest.webmanifest`, `sw.js`, `icon.svg`, `README.md` (só o título), `LICENSE`

Esse repositório ainda está no **protótipo v1** (commit `83e658ab`, "Initial commit beta0.0", 30/11/2026 22:15 America/Sao_Paulo, coautoria Cursor). O `index.html` tem cerca de 9 KB; o v3 deste pacote tem cerca de 27 KB. O `sw.js` publicado ainda usa o cache `rin-v1`.

O projeto do Cursor no Windows se chama "runner" e parece apontar para esse repositório. Confirme o remote (`git remote -v`) antes de gravar arquivos. Não faça push sem o Leonardo pedir.

## Arquitetura do código

Canvas 2D puro, **sem Phaser e sem bundler**. Um único `index.html` com CSS e JavaScript inline (~597 linhas). O service worker só registra se o protocolo não for `file:`.

Arquivos do jogo em `game/`:

| Arquivo | Função |
| --- | --- |
| `index.html` | Jogo completo (v3) |
| `manifest.webmanifest` | PWA: tela cheia, paisagem, nome "Rin – A Mensageira" |
| `sw.js` | Cache-first; o nome do cache neste pacote já é `rin-v3` |
| `icon.svg` | Ícone do app (silhueta da Rin + orbe laranja) |

Decisões que devem ser preservadas:

- **Resolução lógica 960×400.** O canvas escala pela densidade de pixels (`devicePixelRatio`) e pelo menor lado da janela. Todas as coordenadas de jogo, hitboxes e botões de toque usam esse espaço lógico. Não misture pixels de tela com coordenadas lógicas.
- **Passo fixo de 1/120 s.** `update(dt)` roda desacoplado de `draw()`. O loop acumula tempo com teto de 0,25 s para não explodir depois de uma aba em segundo plano. Isso mantém o pulo igual em 60 Hz e nos 90 Hz do tablet.
- **Pointer events + teclado.** As mesmas ações (`pressJump`, `releaseJump`, `motorPress`, `motorRelease`, `usePower`, `setPause`). Pointer events permitem vários dedos ao mesmo tempo (abaixar e usar poder juntos). O jogo pausa sozinho em `visibilitychange` quando a aba some.
- **PWA cache-first.** O service worker responde do cache e só busca na rede se não houver cópia. **A cada versão nova, troque o nome do cache** (`rin-v1`, `rin-v2`, `rin-v3`, `rin-v4`…). Sem isso o tablet continua abrindo a versão antiga. Se a lista de arquivos cacheados crescer (JS, CSS, sprites, áudio), atualize o array `A` em `sw.js`.
- **Objeto `POWERS` + `effects`.** Cada poder é uma entrada com `nome`, `custo`, `canUse` e `activate`. Novos poderes entram aí, não espalhados pelo `update`. Estados temporários são timers em segundos dentro de `state.effects`: `invencivel`, `atravessa`, `escudo`, `engasgado`, `velocidadeExtra`, `dash`, `furia`, `autoDesvio`, `revelar`. `usePower(id)` desconta Eco e chama `activate`.
- **Obstáculos nascem em `SPAWN_X = W + 600`.** Ficam 600 px à direita da borda, para a Visão mostrar alertas antes de entrarem na tela.

Seções atuais do `index.html` (comentários `// ===== ... =====`):

1. Constantes e balanceamento (`W`, `H`, `GROUND`, `GRAV`, `JUMP_V`, `BAL`)
2. Utilitários (`livre`, `overlap`, `burst`, `texto`, `addEco`, `worldMult`)
3. Poderes (`POWERS`, `usePower`, `pronto`)
4. Controles (teclado, `BTNS`, pointer events)
5. Lógica (`spawn`, `gameOver`, `dano`, `destravar`, `tickEffects`, `autoDesvio`, `update`)
6. Desenho (`drawBg`, `drawRin`, `drawVisao`, `drawButtons`, `drawHUD`, `draw`)
7. Loop (`STEP = 1/120`, `frame`)

Funções e variáveis globais que os testes automatizados usam: `state`, `reset`, `update`, `draw`, `POWERS`, `usePower`, `worldMult`, `cv`, `input`. Se modularizar, exponha essas APIs em `window` (ou equivalente) para não quebrar os testes.

### Poderes no v3

| Id | Nome no jogo | Teclas | Eco | Efeito |
| --- | --- | --- | --- | --- |
| `explosao` | Explosão | pulo no ar, X, E, Shift | 35 | Segundo pulo; destrói obstáculos num raio `130 + (velocidade − 360) × 0,3` |
| `motor` | Motor | C ou Z (toque rápido) | 15 | Dash 0,25 s, mundo 1,8×, atravessa; cooldown 1,2 s |
| `motorForte` | Motor forte | segurar C/Z ou o botão por 0,5 s | 60 | Atravessa 3 s, mundo 1,6×; depois engasga 4 s (nenhum poder, fumaça) |
| `infinito` | Infinito | V ou Q | 40 | Escudo 4 s que absorve colisões. **Ainda não freia o mundo ao redor.** |
| `furia` | Fúria | B ou F | 80 | 5 s invencível, quebra o que toca, mundo 2×, aura vermelha; depois vida em 1%. Não ativa se já estiver em 1%. |
| `raio` | Raio | G ou R | 45 | 4 s de desvio automático (antecipa 0,13 s no pulo e 0,3 s no voador); colisão forçada não causa dano |
| — | Dash d'água | — | — | **Não implementado.** |

O engasgo do Motor forte bloqueia todos os poderes (`livre()` exige `effects.engasgado <= 0`).

### Controles de toque

Botões em L, raio lógico 42. Um toque entre dois botões aciona o mais próximo (`btnAt`).

- Coluna da direita, de baixo para cima: Motor (W−52, H−52), Explosão (W−52, H−142), Infinito (W−52, H−232).
- Linha de baixo, da direita para a esquerda: Fúria (W−142, H−50), Raio (W−232, H−50), Visão (W−322, H−50).
- Metade esquerda da tela: pular. Metade direita, fora dos botões: abaixar.
- Botão escurecido sem Eco ou durante o engasgo. Anel branco = tempo do efeito. Motor mostra cooldown como fatia escura e a carga do Motor forte como anel.

Teclado: pular = Espaço / ↑ / W; abaixar = ↓ / S; pausa = P / Esc.

### Balanceamento (objeto `BAL`)

- Vida máxima 100; dano por colisão 34; invulnerabilidade após dano 1 s (piscando); regeneração 2/s.
- Vida travada em 1% após a Fúria: sem regeneração; próximo golpe é fatal. Destrava com 3 orbes ou 20 s (o que vier primeiro); vida vai a 35.
- Eco máximo 100; regeneração 2,5/s; passar obstáculo +4; quase-acerto +8; orbe +12. A partida começa com 40 de Eco.
- Velocidade inicial 360, máxima 900, aceleração +7/s. Multiplicadores só no mundo: o maior entre Motor forte 1,6× e Fúria 2×, vezes dash 1,8×. A Rin não muda a velocidade horizontal base; o “avanço” no dash é um `dashOff` visual/hitbox.

Prioridade de colisão (já no `update`):

1. Dash ou Motor forte: atravessa e quebra.
2. Fúria (`invencivel` no efeito da Fúria): quebra.
3. Escudo do Infinito: absorve.
4. Invulnerabilidade de 1 s ou Raio (`autoDesvio`): passa sem dano.
5. Visão: atravessa 1 obstáculo (`atravessaUm`).
6. Dano: −34, ou fatal com vida travada em 1%.

## Convenções

- Código, comentários visíveis ao time, textos da interface e deste repositório em **pt-BR**.
- Nomes no jogo são originais: Explosão, Motor, Dash d'água, Fúria, Raio, Visão, Infinito, Eco, Maré Sombria, colossos, Rin. Comentários internos podem lembrar a inspiração (Bakugou, Iida, Tobirama, Guy, Killua, Haki, Gojo), mas **nada na tela, no manifest, no README público ou nos sprites deve citar anime**. Visual original, sempre.
- Não adicione Phaser, engines ou dependências pesadas sem discutir com o Leonardo. Canvas puro é decisão consciente (carrega rápido, cache offline simples, controle no tablet).
- Novos poderes: nova entrada em `POWERS`, custo em `BAL`, tecla em `KEY_POWER`, botão em `BTNS` se for da versão 1, timer em `effects` se for estado temporário. Recalcule o layout dos botões no tablet se a quantidade mudar.
- Prefira hitboxes retangulares e efeitos desenhados no canvas até a arte do Designer entrar.
- Não commite `node_modules`, capturas de tela de teste (`s0.png`, `furia-v3.png`, etc.) nem backups (`index-v2-backup.html`) como se fossem o jogo oficial.

## Regras inegociáveis

1. **Nomes e visual originais.** Sem referências diretas a anime no que o jogador vê.
2. **Bump do cache.** Qualquer mudança que o PWA precise baixar de novo exige um nome de cache novo em `sw.js` (`rin-v4`, `rin-v5`…). Avise o Leonardo para reabrir/reinstalar no tablet se a versão antiga persistir.
3. **Testar no tablet.** Mudanças de pulo, velocidade, botões ou layout precisam ser validadas no Redmi Pad 2 (Chrome, PWA instalado, paisagem), não só no desktop. O passo fixo 1/120 existe por causa dos 90 Hz.
4. **Aprovação do Leonardo para a documentação.** Entregas novas (poderes, chefões, decisões técnicas) só entram na Page depois que ele aprovar o texto. Não edite o canvas por conta própria.
5. **Não publique, não faça push e não abra o repo para ninguém** sem o Leonardo pedir explicitamente.

## Como rodar

Na pasta `game/` (ou na raiz do repositório, se os arquivos forem colocados lá):

```bash
python3 -m http.server 8000
```

Abra http://localhost:8000. Abrir o `index.html` como `file://` funciona para jogar no desktop, mas o service worker não registra e o PWA não instala.

Para instalar no Redmi Pad 2: publique com HTTPS (GitHub Pages do repositório já está ligado), abra no Chrome, menu ⋮, "Instalar app". O jogo deve abrir em tela cheia e paisagem, e funcionar offline.

## Como testar

Há uma suíte informal em Playwright (não veio neste pacote; estava em `/workspace/rin/` no ambiente do bot Desenvolvedor):

- `test2.js` — 24 testes da v3 (Fúria, destrave, Raio, Visão, engasgo, toque dos 6 botões, partida até o game over). Foi a suíte que passou sem erros no console.
- `test.js` — smoke da v2 (Explosão, Motor, Infinito).
- `soak.js` — o Raio em velocidade alta por 60–90 s.

Eles dependem de `playwright-core`, Chrome e dos globais do `index.html`. Se modularizar ou mover arquivos, atualize os caminhos e exponha as APIs. Vale trazer `test2.js` para o repositório e torná-lo um script npm, apontando para `http://localhost:8000` em vez de `file://`.

Checagem manual mínima antes de considerar uma mudança pronta:

- Pular, pulo variável (soltar cedo), abaixar, Explosão no ar.
- Motor rápido e Motor forte (engasgo de 4 s bloqueia os outros poderes).
- Infinito, Fúria (vida em 1%, destrave por orbes e por tempo), Raio (desvia de chão e voador), Visão (alerta + 1 atravessar).
- Pausar com P/Esc e ao trocar de aba.
- Recorde persiste depois de recarregar.
- No toque: os 6 botões, pulo à esquerda, abaixar à direita sem acionar botão por engano.
