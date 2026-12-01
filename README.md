# Rin, a Mensageira

Jogo endless runner side-scrolling em Canvas 2D puro. Rin é uma mensageira que corre entre cidades muradas para entregar sua carta antes que a Maré Sombria engula tudo pelo caminho. Colete orbes, supere obstáculos e faça quase-acertos para acumular **Eco** — a energia espiritual usada para ativar poderes durante a corrida (Estrondo, Turbina, Turbina forte, Prancha d'Água, Cúpula do Instante, Oito Brasas, Passo-Relâmpago e Vigília de Ferro).

## Estrutura dos arquivos do jogo

O jogo usa Canvas 2D puro e scripts clássicos carregados em ordem, sem bundler nem engine externa:

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Casca HTML, elemento `<canvas>`, CSS básico e carga ordenada dos scripts |
| `js/config.js` | Constantes da resolução lógica (`960×400`), física, passo fixo (`1/120 s`) e tabela `BAL` |
| `js/audio.js` | Música de fundo, stingers e SFX originais em WebAudio puro, fallback de autoplay, pausa e controle de mute (`rin_muted`) |
| `js/colossos.js` | Colossos da Maré Sombria (O Emparedado, Arrastão e Rasga-Chão), ataques telegrafados, vulnerabilidades e HUD de encontro |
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
- `npm run test:colossos` — casos dos Colossos da Maré Sombria (O Emparedado, Arrastão e Rasga-Chão): aparição por distância, telegrafia na HUD, dano apenas pelo poder certo, rejeição de poderes errados, recompensas/vitória, game over e preservação de física e botões.
- `npm run test:soak` — teste de estabilidade (soak) do Passo-Relâmpago em velocidade máxima por 75 s simulados.

## Instalação como PWA (Redmi Pad 2 / Android)

Para instalar como aplicativo no Redmi Pad 2 (ou em outro dispositivo Android):

1. Publique o repositório em um endereço **HTTPS** (por exemplo, via GitHub Pages em `https://leooos.github.io/running-from-eco/`).
2. Abra o endereço no **Chrome** do tablet.
3. Toque no menu **⋮** e selecione **"Instalar app"**.

O jogo abre em tela cheia no modo paisagem e funciona offline após o primeiro carregamento.

## Empacotamento Android (APK via Capacitor)

O empacotamento nativo para Android fica isolado na pasta `android-app/` usando **Capacitor 7**. O jogo continua em JavaScript puro na raiz do repositório, sem bundler — o script de build apenas copia os arquivos web (`index.html`, `js/`, `manifest.webmanifest`, `icon.svg` e pastas de assets/dados quando presentes) para dentro do pacote Android.

> **Por que Capacitor em vez de TWA?** Uma Trusted Web Activity (TWA) exige o arquivo `/.well-known/assetlinks.json` publicado no domínio raiz (`https://leooos.github.io/`), que este repositório de projeto não controla. Com o Capacitor, o jogo inteiro vai embutido no APK, roda **100% offline desde a primeira abertura**, abre travado em **paisagem** (`sensorLandscape`), em **tela cheia imersiva** (escondendo barras de sistema e aproveitando o recorte da tela) e com a tela mantida acesa durante a corrida.

### Pré-requisitos de build

- **Node.js 20+** (testado com Node 22)
- **JDK 21** (`JAVA_HOME` apontando para o JDK 21)
- **Android SDK** com `platform-tools`, `platforms;android-35` e `build-tools;35.0.0` (pode ser instalado via Android Studio ou Android SDK Command-line Tools), com `ANDROID_HOME` (ou `ANDROID_SDK_ROOT`) configurado

### Como gerar o APK de debug (sideload no Redmi Pad 2)

```bash
cd android-app
npm ci
npm run build:debug
```

O comando acima executa automaticamente:

1. `npm run copy:web` — copia os arquivos do jogo da raiz do repositório para `android-app/www/`.
2. `npx cap sync android` — sincroniza os arquivos web para o projeto nativo Android.
3. Gradle (`gradlew assembleDebug` / `gradlew.bat assembleDebug`) — compila e assina o APK de debug.

O APK gerado fica em:

```text
android-app/android/app/build/outputs/apk/debug/app-debug.apk
```

Outros comandos úteis dentro de `android-app/`:

- `npm run sync` — atualiza apenas os arquivos web dentro do projeto Android sem recompilar o APK.
- `npm run open` — sincroniza e abre o projeto nativo no Android Studio.
- `npm run build:release` — gera o APK de release (`android-app/android/app/build/outputs/apk/release/`).
- `npm run build:aab` — gera o Android App Bundle (`.aab`) para distribuição futura.

> **Assinatura de release (opcional, nunca commitar):** para assinar builds de release localmente, crie o arquivo `android-app/android/key.properties` (ignorado pelo Git) com `storeFile`, `storePassword`, `keyAlias` e `keyPassword`. Nunca commite arquivos `.keystore`, `.jks`, `.apk`, `.aab` nem `key.properties`.

### Como instalar o APK no Redmi Pad 2

- **Via cabo USB (ADB):** ative *Opções do desenvolvedor* e *Depuração USB* no tablet, conecte ao computador e execute:

```bash
adb install -r android-app/android/app/build/outputs/apk/debug/app-debug.apk
```

- **Sem ADB (transferência direta):** copie o arquivo `app-debug.apk` para o Redmi Pad 2 (USB, Drive ou envio local), abra no gerenciador de arquivos do tablet, autorize *"Instalar apps desconhecidos"* para o app usado e confirme a instalação.

O app aparece no tablet como **"Rin – A Mensageira"** com o ícone do jogo e abre direto em paisagem e tela cheia.

## Aviso importante sobre o cache do PWA (`sw.js`)

O service worker (`sw.js`) usa estratégia **cache-first**: ele responde direto do cache local e só busca na rede quando o recurso não está cacheado.

- **A cada nova versão**, altere o nome do cache `C` em `sw.js` (por exemplo, de `rin-v4` para `rin-v5`, `rin-v6`, e assim por diante). Sem essa mudança, o navegador e o tablet continuarão carregando a versão antiga do jogo.
- **Sempre que adicionar novos arquivos** (scripts, estilos, sprites, áudio etc.), inclua todos os caminhos no array `A` dentro de `sw.js` para que fiquem disponíveis offline.

### Se o GitHub Pages parecer “travado” numa versão antiga

O site em [https://leooos.github.io/running-from-eco/](https://leooos.github.io/running-from-eco/) publica a raiz da branch `main`. Quando o deploy está ok (cache `rin-v10` ou superior no `sw.js` publicado), mas o celular/tablet ainda mostra retângulos, poderes antigos ou um `index.html` monolítico, o problema é o **cache local do service worker** (ou do PWA instalado), não o Pages.

**Chrome no Android (aba ou PWA instalado):**

1. Abra o site no Chrome (não só pelo atalho do app, se possível).
2. Toque no cadeado / ícone **ⓘ** à esquerda do endereço → **Permissões** / **Configurações do site** (em alguns aparelhos: menu **⋮** → **Informações do site**).
3. Toque em **Limpar e redefinir** / **Excluir dados do site** (ou *Clear & reset* / *Delete site data*) e confirme.
4. Feche todas as abas do jogo e, se o PWA estiver instalado, force o fechamento do app nas apps recentes.
5. Reabra [https://leooos.github.io/running-from-eco/](https://leooos.github.io/running-from-eco/) com internet. O `sw.js` deve mostrar `rin-v10` (ou superior) e a arte/sprites devem carregar.

**Atalhos úteis:**

- Hard refresh no desktop: `Ctrl+Shift+R` (Windows/Linux) ou `Cmd+Shift+R` (macOS).
- Conferir a versão publicada sem cache do app: abra `https://leooos.github.io/running-from-eco/sw.js` numa aba anônima e veja a linha `const C = 'rin-v…';`.

Se a aba anônima já mostra a versão nova e o app instalado ainda não, desinstale o PWA e instale de novo pelo menu **⋮** → **Instalar app**.
