# BACKLOG.md — Rin, a Mensageira

Tasks prontas para virar cards no board do projeto Cursor. Cada item tem título, descrição, critério de aceite e prioridade.

Prioridades: **P0** agora (migração e base), **P1** para fechar a versão 1, **P2** para a versão no tablet / app.

Sugestão de colunas: `A fazer` · `Em andamento` · `Revisão do Leonardo` · `Feito`.

Antes de mover um card para Feito, releia as regras de `AGENTS.md` (nomes originais, bump do cache se a mudança for para o PWA, teste no tablet quando mudar controles ou física, aprovação do Leonardo antes de atualizar a Page de documentação).

---

## P0 — Trazer o protótipo v3 para o repositório

**Descrição.** O projeto do Cursor deve ficar com o jogo jogável da v3, não com o protótipo v1 que hoje está em `leooos/running-from-eco`. Copie os arquivos de `game/` deste pacote (`index.html`, `manifest.webmanifest`, `sw.js`, `icon.svg`) para o local que o repositório já usa (hoje a raiz). Confirme o remote com `git remote -v`: o GitHub visível é `leooos/running-from-eco` (Pages em https://leooos.github.io/running-from-eco/); não há repo chamado `runner` nem `rin-runner`. O `sw.js` deste pacote já usa o cache `rin-v3`. Atualize o `README.md` com o nome do jogo, como rodar e o aviso do cache. Traga também `AGENTS.md` e `BACKLOG.md` para a raiz. Não faça push até o Leonardo pedir.

**Critério de aceite.**

- No working copy, abrir o jogo pelo servidor local mostra a tela "RIN, A MENSAGEIRA" com os 6 botões (Motor, Explosão, Infinito, Fúria, Raio, Visão).
- `sw.js` declara `rin-v3` e cacheia `./`, `index.html`, `manifest.webmanifest` e `icon.svg`.
- `AGENTS.md` e `BACKLOG.md` estão no repositório.
- O `README.md` explica como servir a pasta e que, a cada versão, o nome do cache precisa mudar.
- Nada foi enviado ao remoto sem pedido explícito.

**Prioridade:** P0.

---

## P0 — Modularizar o index.html único

**Descrição.** O jogo inteiro vive num único `index.html` de ~597 linhas, com seções já marcadas por comentários. Separar em arquivos deixa o board e os PRs tratáveis, sem mudar o comportamento. Uma divisão que respeita a arquitetura atual:

- `index.html` — shell, canvas, (opcional) CSS curto ou `css/style.css`.
- `js/config.js` — `W`, `H`, `GROUND`, `GRAV`, `JUMP_V`, `BAL`, `SPAWN_X`, `STEP`.
- `js/powers.js` — `POWERS`, `usePower`, `pronto`, `livre`.
- `js/input.js` — teclado, `BTNS`, pointer events, pausa por visibilidade.
- `js/logic.js` — `reset`, `spawn`, colisão, `tickEffects`, `autoDesvio`, `update`.
- `js/render.js` — `draw*` e efeitos visuais.
- `js/main.js` — `resize`, loop de passo fixo, registro do `sw.js`.

Pode ser scripts clássicos em ordem (mais simples para um PWA sem bundler) ou módulos ES. Em qualquer caso, exponha no `window` o que os testes usam: `state`, `reset`, `update`, `draw`, `POWERS`, `usePower`, `worldMult`, `cv`, `input`. Atualize a lista de arquivos em `sw.js` e **suba o cache para `rin-v4`**. Não introduza Phaser nem um bundler só para essa quebra. Não altere balanceamento, física nem controles neste card.

**Critério de aceite.**

- O `index.html` deixa de concentrar a lógica; cada módulo tem uma responsabilidade clara.
- Uma partida no desktop se comporta como a v3 monolítica: mesmos poderes, teclas, botões, colisão e números de `BAL`.
- Os globais (ou uma API equivalente) continuam acessíveis para os testes.
- `sw.js` lista todos os novos arquivos estáticos e usa um cache novo (`rin-v4` ou seguinte).
- Servir a pasta com `python3 -m http.server` carrega o jogo sem erro no console.

**Prioridade:** P0.

---

## P1 — Trazer e estabilizar os testes automatizados

**Descrição.** A v3 foi validada com 24 testes em Playwright (`test2.js` no ambiente do bot Desenvolvedor), mais um smoke da v2 e um soak do Raio. Esses scripts não vieram em `game/`. Recriar ou portar a suíte para o repositório, apontando para o servidor local em vez de `file://`, e rodá-la depois da modularização.

**Critério de aceite.**

- Existe um comando documentado no `README` (por exemplo `npm test`) que sobe o jogo e roda os testes.
- Os casos da v3 continuam cobertos: Fúria e destrave (orbes e tempo), Raio (chão, voador, velocidade alta, colisão sem dano), Visão (1 atravessar e expirar), engasgo bloqueando poderes, toque dos 6 botões, partida sem input termina em game over.
- A suíte passa no código modularizado, sem erros no console da página.
- `node_modules` não é commitado.

**Prioridade:** P1.

---

## P1 — Implementar o Dash d'água

**Descrição.** Último poder aprovado da versão 1 que ainda não está no jogo. Inspiração interna: dash de água do Tobirama. No jogo o nome é **Dash d'água**. A Rin desliza num jato de água por cima de buracos e espinhos. Hoje o `spawn` só cria obstáculos de chão e voadores: será preciso adicionar buracos e/ou espinhos como tipos novos, senão o poder não tem o que fazer. Entrada nova em `POWERS`, custo e duração em `BAL`, tecla e botão de toque (recalcular o layout em L; validar no tablet). Visual original (faixa ou jato de água), sem referência a anime. O engasgo do Motor forte também bloqueia este poder.

**Critério de aceite.**

- O poder aparece na tela inicial, no HUD/botões e gasta Eco.
- Sobre um buraco ou espinho, o dash atravessa sem dano durante o efeito; sem o poder, esses obstáculos ferem ou derrubam a Rin.
- `canUse` / `usePower` seguem o padrão dos outros poderes; engasgo impede o uso.
- Teclado e toque funcionam; os 6 botões antigos continuam acionáveis (o sétimo não cobre a zona de abaixar por engano).
- Nomes e efeitos na tela são originais.
- Testes novos para o caso feliz e para o dano sem o poder.

**Prioridade:** P1.

---

## P1 — Infinito: desacelerar os obstáculos ao redor

**Descrição.** O Infinito já coloca um escudo de 4 s que absorve colisões. A descrição aprovada da versão 1 é: "escudo que freia tudo ao redor por alguns segundos". A Page registra que isso ainda não foi feito. Durante o efeito, obstáculos, orbes e o avanço do mundo perto da Rin devem desacelerar (sem quebrar o passo fixo nem os multiplicadores da Fúria/Motor de um jeito incompreensível). O escudo que absorve colisão permanece. Ajuste o valor em `BAL` se precisar, e documente o número escolhido para o Leonardo aprovar depois na Page.

**Critério de aceite.**

- Com o Infinito ativo, os obstáculos visíveis (ou num raio definido) se movem visivelmente mais devagar do que o resto da partida na mesma velocidade base.
- O escudo continua absorvendo colisões por 4 s (ou pela duração que estiver em `BAL`).
- Ao terminar o efeito, a velocidade dos obstáculos volta ao normal sem "pulo" que teleporta a Rin para dentro de um hitbox.
- Há um teste que mede a distância percorrida por um obstáculo com e sem o efeito.

**Prioridade:** P1.

---

## P1 — Colossos (chefões da Maré Sombria)

**Descrição.** A cada certa distância aparece um colosso da Maré. Cada um só cai com um poder específico; os outros poderes não o derrotam (podem no máximo ajudar a sobreviver). Trabalhe com o que o Roteirista já tiver nomeado e com o encaixe de fraquezas; se a lista de chefões ainda não estiver aprovada pelo Leonardo, proponha uma tabela (nome original, visual genérico, poder que o vence, telegrafia) e espere a aprovação antes de considerar a lore fechada. Comece por 2 ou 3 colossos jogáveis, com hitbox clara, padrão de ataque simples e um aviso na HUD ("use Fúria", etc.) que não cite anime.

**Critério de aceite.**

- Depois de uma distância (ou pontuação) configurável, um colosso entra pela direita e a corrida normal de obstáculos se adapta (pausa ou rareia o spawn comum).
- Só o poder certo encerra o encontro; usar o poder errado não mata o chefão.
- Derrota = recompensa (Eco, pontuação ou orbes) e retorno à corrida. Falha = dano grave ou game over, consistente com o sistema de vida.
- Nomes e visual originais.
- Pelo menos um teste por colosso implementado (poder certo vence; poder errado não).

**Prioridade:** P1.

---

## P2 — Arte e sprites originais

**Descrição.** Substituir os retângulos atuais (Rin, obstáculos, orbes, colossos, efeitos de poderes, fundo das cidades muradas, ícone do PWA) pela arte do Designer de Personagens. Não inventar um visual "definitivo" no lugar do Designer. Enquanto a arte não chegar, o placeholder pode permanecer. Integre sprites em folha ou frames, mantenha as hitboxes lógicas (não use o tamanho do PNG como caixa de colisão sem revisar), e acrescente os novos arquivos ao cache do `sw.js` com bump de versão. O Leonardo precisa aprovar a arte antes de ela ser descrita como oficial na Page.

**Critério de aceite.**

- Rin, pelo menos os obstáculos de chão e voadores, e os efeitos dos poderes da v1 usam a arte aprovada.
- Hitboxes continuam nas dimensões lógicas atuais (ou são reajustadas de propósito, com o pulo e o abaixar retestados).
- `sw.js` cacheia os novos assets e tem nome de cache novo.
- Nenhum sprite ou texto visível cita anime.

**Prioridade:** P2. Depende do Designer e da aprovação do Leonardo.

---

## P2 — Áudio

**Descrição.** Música de corrida, stingers de game over / chefão, e efeitos para pulo, Explosão, Motor, Infinito, Fúria, Raio, Visão, Dash d'água, coleta de Eco, dano e destrave. Incluir mute na HUD (tecla e toque) e lembrar a preferência no `localStorage`. Começar mudo se o navegador bloquear autoplay. Cachear os arquivos no service worker (bump do cache). Evitar faixas com direitos de anime ou de terceiros.

**Critério de aceite.**

- Há som nos eventos principais e uma forma clara de mutar/desmutar que sobrevive ao reload.
- O jogo não quebra se o áudio falhar ou for bloqueado.
- Arquivos de áudio entram no cache do PWA com nome de cache novo.
- As faixas são originais ou claramente livres de uso.

**Prioridade:** P2.

---

## P2 — Ajustes no Redmi Pad 2

**Descrição.** Sessão de playtest no tablet (Chrome / PWA instalado, paisagem, 90 Hz): tamanho e posição dos botões, zona de pulo vs abaixar, sensação do pulo (`JUMP_V`, `GRAV`, pulo variável), curva de velocidade e espaçamento dos obstáculos. Pointer events com vários dedos (abaixar + poder) precisam funcionar. Anote o que mudou em `BAL` para o Leonardo aprovar depois na Page. Não balancear só no desktop.

**Critério de aceite.**

- Lista curta do que foi testado no Redmi Pad 2 (botões, pulo, velocidade, PWA offline, pausa ao sair do app).
- Ajustes aplicados e retestados no aparelho, não apenas no emulador.
- Polegar direito alcança os botões sem tapar a Rin; o polegar esquerdo pula sem acionar poder.
- O passo fixo 1/120 continua; o pulo não “flutua” nem “fica pesado” só no 90 Hz.

**Prioridade:** P2.

---

## P2 — Empacotamento Android (TWA ou Capacitor)

**Descrição.** Transformar o PWA num app instalável na Play Store / sideload para o Redmi Pad 2. Preferência inicial: TWA (Trusted Web Activity) se o GitHub Pages (ou outro host HTTPS) for a fonte da verdade; Capacitor se precisarmos de APIs nativas (áudio em background, imersivo, etc.). Orientação travada em paisagem, tela cheia, ícone e nome "Rin – A Mensageira". Documentar no README como gerar o APK/AAB. Não publicar na loja sem o Leonardo pedir.

**Critério de aceite.**

- Um APK (ou AAB) instala no Redmi Pad 2, abre em paisagem e tela cheia e roda a versão atual do jogo, inclusive offline depois do primeiro carregamento.
- O README descreve o caminho escolhido (TWA ou Capacitor) e os comandos de build.
- Ícone e nome batem com o manifest.
- Nada foi enviado à Play Store automaticamente.

**Prioridade:** P2.
