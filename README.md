# Rin, a Mensageira

Jogo endless runner side-scrolling em Canvas 2D puro. Rin é uma mensageira que corre entre cidades muradas para entregar sua carta antes que a Maré Sombria engula tudo pelo caminho. Colete orbes, supere obstáculos e faça quase-acertos para acumular **Eco** — a energia espiritual usada para ativar poderes durante a corrida (Explosão, Motor, Motor forte, Infinito, Fúria, Raio e Visão).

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

- **A cada nova versão**, altere o nome do cache `C` em `sw.js` (por exemplo, de `rin-v3` para `rin-v4`, `rin-v5`, e assim por diante). Sem essa mudança, o navegador e o tablet continuarão carregando a versão antiga do jogo.
- **Sempre que adicionar novos arquivos** (scripts, estilos, sprites, áudio etc.), inclua todos os caminhos no array `A` dentro de `sw.js` para que fiquem disponíveis offline.
