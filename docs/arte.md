# Arte: Rin, a Mensageira

Proposta de arte de produção, versão 1.0, **aguardando aprovação do Leonardo**. Todos os PNGs são gerados por `tools/gerar_arte.py`, a partir de mapas de pixels e primitivas com a paleta exata abaixo, então tamanhos, quadros e cores são sempre os mesmos.

## 1. Estilo visual

- Pixel art de 16 bits, sem anti-aliasing, desenhada na grade nativa do jogo: **1 pixel de arte = 1 pixel lógico** na tela de 960×400.
- Entardecer dessaturado ao fundo e Maré Sombria em roxo escuro. O lenço vermelho da Rin, a cor de Eco (teal) e a cor de cada poder são o que mais salta aos olhos.
- **Silhueta primeiro:** tudo precisa ser reconhecido só pela forma, em 1 segundo, com o jogo rápido.
- **Regra de leitura:** o que é do mundo é quadrado e marrom ou cinza (muralha, carroça, estacas, viga, fosso). O que é da Maré é arredondado e roxo (mariposa, lesma, sapo, colossos).
- **Perigo sempre em `#FF4D6D`:** rachaduras, pontas, olhos e pontos fracos. O cenário nunca usa essa cor.
- **Contorno de 1 px `#1B1626`** (nunca preto puro) na Rin, nos obstáculos e nas criaturas. O cenário não tem contorno, para ficar para trás. Nos colossos, o contorno fica só em garras, presas, correntes e ponto fraco, para eles não roubarem a atenção da Rin.
- **Sem transparência parcial:** todo pixel é opaco ou vazio. Névoa, fantasma e translucidez são feitos com pontilhado (padrão Bayer ou xadrez).

## 2. Escala e renderização

| Item | Valor |
| --- | --- |
| Resolução lógica | 960×400 |
| Linha do chão | `GROUND = 340` (a pista tem 60 px até a borda de baixo) |
| Fator em relação à direção de arte (320×180) | ×2 em altura de personagem: Rin de 24 px virou 48 px |
| Rin | quadros de **32×48**, corpo com cerca de 44 px de altura |
| Obstáculos | 16 a 72 px de altura, nada acima de 72 px |
| Colossos | 80 a 192 px de altura; o Arrastão tem 384 px de comprimento |

- No canvas, use `ctx.imageSmoothingEnabled = false` e desenhe sempre em coordenadas inteiras (`Math.round`).
- No CSS do canvas, use `image-rendering: pixelated`.
- No Redmi Pad 2 (2560×1600), 960×400 vezes 2,67 não é um fator inteiro, então alguns pixels ficam 1 px maiores que outros. Para ficar perfeito, desenhe num canvas de 960×400 e amplie por um fator inteiro (×2 = 1920×800), centralizado com faixas de céu ou Maré nas bordas. Se preferir encher a tela, o fator 2,67 com `pixelated` também funciona, com uma leve irregularidade.

## 3. Paleta

### Rin (15 cores)

| Nome | Hex | Uso |
| --- | --- | --- |
| Contorno | `#1B1626` | Linha de 1 px de tudo que tem contorno |
| Cabelo | `#7A3B2E` | Castanho avermelhado |
| Cabelo sombra | `#4E2420` | Nuca e rabo de cavalo |
| Pele | `#F0B98F` | Rosto, mãos |
| Pele sombra | `#C78462` | Orelha, mão de trás |
| Lenço | `#E8503A` | A cor mais viva da Rin |
| Lenço sombra | `#A8322F` | Dobras e ponta de baixo |
| Jaqueta | `#F2E6C9` | Creme de mensageira |
| Jaqueta sombra | `#C9B48C` | Costas, braço de trás, poeira |
| Calça | `#3A4A8C` | Perna da frente |
| Calça sombra | `#26305F` | Perna de trás e botas |
| Bolsa | `#B5793E` | Bolsa de cartas |
| Alça | `#7A4A25` | Alça, aba e moldura da lanterna |
| Eco | `#5CF2E0` | Olhos, broche e luz da lanterna |
| Carta | `#FFF8E8` | Envelope (com selo `#E8503A`) e brilhos |

### Mundo (cenário e obstáculos do mundo)

| Nome | Hex | Uso |
| --- | --- | --- |
| Céu alto | `#F7C58B` | Topo do céu |
| Céu médio | `#F0AE7D` | Transição em pontilhado |
| Céu baixo | `#E8946B` | Horizonte |
| Sol | `#FFE3B0` | Sol baixo |
| Nuvem / sombra | `#FBD6A4` / `#E9A982` | Nuvens |
| Longe 1 / 2 | `#C99A93` / `#B48B92` | Colinas e cidades distantes |
| Muralha | `#8C7B8F` | Muralhas próximas, pedra da muralha quebrada |
| Muralha luz / sombra | `#A898A8` / `#6E5F73` | Topo e juntas da pedra |
| Janela | `#FFD9A0` | Janelas acesas |
| Chão / luz / sombra / fundo | `#5A4A5E` / `#74627A` / `#3E3245` / `#2E2436` | Pista em camadas |
| Madeira / luz / sombra | `#7A4A25` / `#9A6334` / `#4E2E18` | Carroça, viga, poste |
| Ferro / luz | `#5A4A5E` / `#8A7A90` | Estacas, braçadeiras, eixo |

### Maré Sombria e perigo

| Nome | Hex | Uso |
| --- | --- | --- |
| Maré | `#2A1F3D` | Névoa sólida, sombra das criaturas |
| Maré clara | `#4B3A6B` | Corpo das criaturas e colossos |
| Maré luz | `#6B5A8A` | Luz no topo dos corpos, vidro do Espectro |
| Perigo | `#FF4D6D` | Tudo que machuca, olhos e pontos fracos |
| Perigo luz | `#FFB3C1` | Brilho do ponto fraco, ponta piscando |
| Perigo escuro | `#B02A4A` | Fornalha apagada, rachadura no chão |

### Poderes (cor principal, apoio e núcleo)

| Poder | Cores | Forma do ícone |
| --- | --- | --- |
| Explosão | `#FF6A2B`, `#FFD23F`, `#FFFFFF` | Estrela de 8 pontas |
| Motor | `#8CFF5A`, `#2E9E4F`, aço `#9AA7B8` | Duas setas e riscos de velocidade |
| Dash d'água | `#2F8CF0`, `#8FD4FF`, espuma `#FFFFFF` | Onda que enrola sobre a prancha |
| Fúria | `#FF3D5A`, `#FF9BB0`, `#FFFFFF` | Anel de 8 marcas e chama |
| Raio | `#FFF36B`, contorno `#5A4BFF`, `#FFFFFF` | Raio em zigue-zague |
| Visão | `#7A3CFF`, `#1B1626`, `#C9A8FF` | Olho com ondas de observação |
| Infinito | `#5CF2E0`, `#1B7C86`, `#FFFFFF` | Cúpula com brilho na borda |

### Extras

| Hex | Uso |
| --- | --- |
| `#B8FFF6` | Núcleo claro da orbe de Eco |
| `#FFD23F` | Estrelinhas do quadro de dano da Rin |

### Interface

| Nome | Hex | Uso |
| --- | --- | --- |
| Fundo do botão | `#2A1F3D` (luz `#3A2C52`) | Botões de poder |
| Borda do botão | cor do poder, 3 px, e `#1B1626` por dentro | Botões de poder |
| Texto | `#FFF8E8` | HUD |
| Barra de Eco | `#5CF2E0` sobre `#1B7C86` | HUD |

## 4. Regras de legibilidade

1. A Rin fica a cerca de um quarto da tela, a partir da esquerda (x ≈ 240), e é sempre o ponto mais vivo da tela.
2. Nada do cenário usa `#FF4D6D`, teal de Eco ou o vermelho do lenço.
3. Os olhos das criaturas têm pelo menos 2×2 px (os da mariposa e do sapo têm 3×2). O ponto fraco dos colossos tem 8 px ou mais e borda `#1B1626`.
4. O que pede para abaixar fica com a borda de baixo a **36 px ou mais do chão**: acima da Rin abaixada (cerca de 25 px) e abaixo da cabeça dela em pé (cerca de 44 px).
5. O que pede pulo tem no máximo 40 px de altura, e o pulo longo (carroça) tem no máximo 64 px de largura.
6. Flash branco só por 1 quadro (dano da Rin e dano dos colossos).
7. Efeitos de poder nunca cobrem o rosto da Rin.

## 5. Rin

Todas as folhas têm quadros de 32×48 numa linha só. **Pivô (16, 48):** desenhe em `(rin.x − 16, rin.y − 48)`, com `rin.y = GROUND` no chão. As caixas de colisão são `[x, y, largura, altura]` dentro do quadro.

| Animação | Arquivo | Quadros | fps | Como usar | Colisão sugerida |
| --- | --- | ---: | ---: | --- | --- |
| Correr | `rin_correr.png` | 8 | 12 (até 18 em velocidade alta) | Ciclo que fecha. Lenço e rabo de cavalo ondulam, a bolsa quica 1 px atrasada e a lanterna pisca a cada 2 quadros | 11, 8, 14, 38 |
| Parada | `rin_parada.png` | 4 | 4 | Tela inicial: respira e o lenço cai | 11, 8, 14, 38 |
| Pular | `rin_pular.png` | 3 | fixo | 0 subida (vy < −200), 1 ápice (\|vy\| ≤ 200), 2 queda (vy > 200) | 11, 6, 14, 36 |
| Aterrissar | `rin_aterrissar.png` | 2 | 15 | Uma vez ao tocar o chão | 11, 10, 14, 36 |
| Abaixar e deslizar | `rin_abaixar.png` | 4 | 10 | 0 e 1 uma vez na entrada, 2 e 3 em ciclo enquanto abaixada, com poeira | 8, 27, 20, 20 |
| Dano (tropeço) | `rin_dano.png` | 3 | 12 | 0 branco com estrelas (80 ms, congela a tela), 1 tropeço com careta, 2 recuperação | 11, 8, 14, 38 |
| Game over | `rin_gameover.png` | 6 | 8 | Cai de joelhos, vira silhueta roxa, a carta voa, a Maré cobre e termina num quadro vazio | sem colisão |
| Pose de poder | `rin_poder.png` | 2 | 10 | 100 ms por cima da corrida ao ativar um poder | 11, 8, 14, 38 |

A caixa de colisão atual do protótipo (34×56) é maior que a nova Rin. Ao integrar, troque pelas caixas acima e reteste o pulo e o abaixar.

Trocas de paleta (sem quadros novos): na Fúria, a pele fica `#FF9BB0` e os olhos ficam `#FFFFFF`. No 1% de vida, use a jaqueta `#C9B48C` e faça a Rin tremer 1 px. No Armamento da Visão, troque a roupa por `#1B1626` com brilho `#7A3CFF`.

## 6. Obstáculos

**Pivô:** é o ponto que encosta no chão (base-centro). Desenhe em `(x − pivô.x, GROUND − pivô.y)`.

| Obstáculo | Arquivo | Quadro | Quadros e fps | Ação | Posição | Colisão |
| --- | --- | --- | --- | --- | --- | --- |
| Muralha quebrada | `obstaculo_muralha.png` | 40×40 | 1 | Pular | No chão | 4, 6, 32, 34 |
| Muralha destruída | `obstaculo_muralha_quebra.png` | 64×56 | 4 a 20 fps, uma vez | Explosão | Troca pela muralha | sem colisão |
| Carroça tombada | `obstaculo_carroca.png` | 64×36 | 2 a 6 fps (roda gira) | Pulo longo | No chão | 4, 8, 58, 28 |
| Estacas de ferro | `obstaculo_estacas.png` | 48×20 | 2 a 2 fps (pontas piscam) | Pular ou Dash d'água | No chão | 3, 6, 42, 14 |
| Fosso | `obstaculo_fosso.png` | 64×66 | 2 a 4 fps (borda brilha) | Pular ou Dash d'água | Linha do chão em y = 6 do quadro, então desenhe em `GROUND − 6` | queda se os pés estiverem em x 12 a 52 |
| Viga de portão caída | `obstaculo_viga.png` | 72×72 | 3 a 6 fps (estandarte) | Abaixar | No chão; o poste é fundo, só a viga colide | 0, 26, 62, 10 (base a 36 px do chão) |
| Mariposa da Maré | `obstaculo_mariposa.png` | 32×24 | 4 a 10 fps | Abaixar | Topo do quadro em `GROUND − 48` (colisão entre 30 e 42 px do chão) | 6, 6, 20, 12 |
| Lesma de névoa | `obstaculo_lesma.png` | 32×16 | 4 a 8 fps | Pular | No chão | 3, 6, 26, 10 |
| Sapo de névoa | `obstaculo_sapo.png` | 32×32 | 6 a 10 fps | Pular no tempo certo | No chão; 0 e 1 agacha (aviso), 2 a 4 salta, 5 cai | 7, 14, 18, 16 |

O fosso tem 64 px. Para fossos de 48 a 80 px, desenhe a borda esquerda (x 0 a 31) e a direita (x 32 a 63) separadas e preencha o meio com `#2A1F3D`.

## 7. Orbes de Eco

| Arquivo | Quadro | Quadros e fps | Uso |
| --- | --- | --- | --- |
| `orbe_eco.png` | 20×20 | 6 a 10 fps, em ciclo | Orbe coletável; brilho gira e halo pontilhado pulsa. Colisão 2, 2, 16, 16 (ou círculo de raio 8) |
| `orbe_eco_coleta.png` | 32×32 | 4 a 20 fps, uma vez | Anel que se abre ao coletar, centrado na orbe |

## 8. Colossos da Maré

Os 7 colossos validados pelo Roteirista, na ordem de aparição. Cada um tem 3 folhas (`_parado`, `_aviso`, `_dano`). O **pivô é base-centro** (largura/2, altura). O ponto fraco está em `ponto_fraco` no `manifest.json`, em coordenadas do quadro.

| Ordem | Colosso | Quadro | Cai com | Ponto fraco | Aviso (telegrafia) |
| --- | --- | --- | --- | --- | --- |
| 1 | O Emparedado | 192×160 | Explosão | Núcleo atrás do escudo de blocos da terceira muralha | Escudo sobe e a borda pisca em `#FF4D6D` |
| 2 | Arrastão | 384×80 (só parte aparece) | Motor | Lanterna de mensageiro na cabeça, mesmo desenho da lanterna da Rin, com luz rosa apodrecida | Segmentos acendem de trás para a frente |
| 3 | Rasga-Chão | 192×112 (domo acima da pista) | Dash d'água | Coração com reflexo úmido `#8FD4FF`, a última água do rio | A boca abre e uma rachadura rosa corre pelo chão até a Rin |
| 4 | Espectro Velado | 112×192 (flutua) | Visão | Máscara com borda `#FF4D6D` | Some em pontilhado e restam só os olhos |
| 5 | Tecelã de Agulhas | 224×160 (presa no topo, `y = 0`) | Raio | Cacho de olhos | As patas se abrem e as agulhas faíscam em `#FFF36B` |
| 6 | O Acorrentado | 256×192 | Fúria | 8 cadeados | O braço sobe e treme 2 px |
| 7 | O Arremessador | 256×192 (entra pela esquerda) | Infinito | Fornalha na barriga, a Pedra-Canto de Aureana apodrecida | A fornalha abre e acende e os braços recuam com pedras |

| Animação | Quadros | fps | Uso |
| --- | ---: | ---: | --- |
| Parado | 4 | 6 | Ciclo: respira 2 px |
| Aviso | 3 | 6 | Toca uma vez e segura o último quadro até o ataque. Dura entre 0,4 e 0,8 s, nunca menos de 0,4 s |
| Dano | 2 | 12 | 0 branco por 1 quadro, 1 recuo de 4 px com rachadura no ponto fraco |

Extras: `colosso_6_acorrentado_cadeados.png` tem 9 quadros, e o quadro N mostra N cadeados quebrados (use como estado). `colosso_7_arremessador_pedra.png` é o pedregulho arremessado, com 24×24, 4 quadros e 12 fps girando.

Ainda não estão feitos e ficam para a próxima etapa: o ataque, a entrada (que sai da névoa) e a queda (que vira névoa e solta orbes). Até lá, dá para simular a entrada e a queda no código com o pontilhado da Maré.

## 9. Cenário e parallax

Ordem de desenho, de trás para a frente. A velocidade é o fator sobre o deslocamento do mundo (1,0 = mesma velocidade dos obstáculos).

| Camada | Arquivo | Tamanho | Posição | Velocidade | Repete |
| --- | --- | --- | --- | ---: | --- |
| 1. Céu e sol | `cenario_ceu.png` | 960×400 | (0, 0) | 0 | não |
| 2. Nuvens | `cenario_nuvens.png` | 960×180 | y = 20 | 0,05 | sim |
| 3. Muralhas distantes | `cenario_muralhas_longe.png` | 960×200 | base em y = 340 (y = 140) | 0,15 | sim |
| 4. Muralhas próximas e cidade | `cenario_muralhas_perto.png` | 960×240 | base em y = 340 (y = 100) | 0,35 | sim |
| 5. Chão | `cenario_chao.png` | tile 64×60 | y = 340 | 1,0 | sim (15 tiles) |
| 6. Obstáculos, orbes e Rin | — | — | — | 1,0 | — |
| 7. Colosso | — | — | — | — | — |
| 8. Maré Sombria | `cenario_mare.png` | 256×400, 4 quadros a 6 fps | presa à esquerda; x entre −200 (longe) e 0 (perto) conforme o perigo | — | não |

Para repetir na horizontal: `x = −(deslocamento × velocidade) % largura`, desenhando a camada em `x` e em `x + largura`.

## 10. Ícones

- Botões de poder: `assets/ui/poderes/poder_<nome>.png`, com 64×64. Cada um tem fundo `#2A1F3D` e borda e símbolo na cor do poder. Para o estado indisponível, desenhe com `ctx.globalAlpha = 0.4` ou em cinza no código. Se for desenhar em 48 ou 96 px, amplie só por inteiros (×1, ×2) ou use o de 64 direto.
- Ícone do app: `assets/icones/app_icone_192.png` e `app_icone_512.png`. São opacos (RGB) e mostram a Rin de perfil com o lenço vermelho sobre o entardecer e a Maré embaixo. São feitos a partir de uma base de 32×32 ampliada 6× e 16×, e o rosto fica dentro do centro de 80%, então servem como `any` e `maskable`. Exemplo para o `manifest.webmanifest`:

```json
"icons": [
  {"src": "assets/icones/app_icone_192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"},
  {"src": "assets/icones/app_icone_512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}
]
```

## 11. Tabela de arquivos

São 57 arquivos. A mesma lista está em `assets/manifest.json`, com o uso de cada um. Cada PNG é uma faixa horizontal: o quadro `i` fica em `x = i × largura`, `y = 0`. A colisão é `[x, y, largura, altura]` dentro do quadro.

| Arquivo | Quadro (px) | Quadros | fps | Loop | Pivô | Colisão sugerida |
| --- | --- | ---: | ---: | --- | --- | --- |
| `assets/rin/rin_correr.png` | 32x48 | 8 | 12 | sim | 16, 48 | 11, 8, 14, 38 |
| `assets/rin/rin_parada.png` | 32x48 | 4 | 4 | sim | 16, 48 | 11, 8, 14, 38 |
| `assets/rin/rin_pular.png` | 32x48 | 3 | fixo | não | 16, 48 | 11, 6, 14, 36 |
| `assets/rin/rin_aterrissar.png` | 32x48 | 2 | 15 | não | 16, 48 | 11, 10, 14, 36 |
| `assets/rin/rin_abaixar.png` | 32x48 | 4 | 10 | não | 16, 48 | 8, 27, 20, 20 |
| `assets/rin/rin_dano.png` | 32x48 | 3 | 12 | não | 16, 48 | 11, 8, 14, 38 |
| `assets/rin/rin_gameover.png` | 32x48 | 6 | 8 | não | 16, 48 | - |
| `assets/rin/rin_poder.png` | 32x48 | 2 | 10 | não | 16, 48 | 11, 8, 14, 38 |
| `assets/obstaculos/obstaculo_muralha.png` | 40x40 | 1 | fixo | não | 20, 40 | 4, 6, 32, 34 |
| `assets/obstaculos/obstaculo_muralha_quebra.png` | 64x56 | 4 | 20 | não | 32, 56 | - |
| `assets/obstaculos/obstaculo_carroca.png` | 64x36 | 2 | 6 | sim | 32, 36 | 4, 8, 58, 28 |
| `assets/obstaculos/obstaculo_estacas.png` | 48x20 | 2 | 2 | sim | 24, 20 | 3, 6, 42, 14 |
| `assets/obstaculos/obstaculo_fosso.png` | 64x66 | 2 | 4 | sim | 32, 6 | 12, 6, 40, 60 |
| `assets/obstaculos/obstaculo_viga.png` | 72x72 | 3 | 6 | sim | 36, 72 | 0, 26, 62, 10 |
| `assets/obstaculos/obstaculo_mariposa.png` | 32x24 | 4 | 10 | sim | 16, 12 | 6, 6, 20, 12 |
| `assets/obstaculos/obstaculo_lesma.png` | 32x16 | 4 | 8 | sim | 16, 16 | 3, 6, 26, 10 |
| `assets/obstaculos/obstaculo_sapo.png` | 32x32 | 6 | 10 | não | 16, 32 | 7, 14, 18, 16 |
| `assets/orbes/orbe_eco.png` | 20x20 | 6 | 10 | sim | 10, 10 | 2, 2, 16, 16 |
| `assets/orbes/orbe_eco_coleta.png` | 32x32 | 4 | 20 | não | 16, 16 | - |
| `assets/cenario/cenario_ceu.png` | 960x400 | 1 | fixo | não | 0, 400 | - |
| `assets/cenario/cenario_nuvens.png` | 960x180 | 1 | fixo | não | 0, 180 | - |
| `assets/cenario/cenario_muralhas_longe.png` | 960x200 | 1 | fixo | não | 0, 200 | - |
| `assets/cenario/cenario_muralhas_perto.png` | 960x240 | 1 | fixo | não | 0, 240 | - |
| `assets/cenario/cenario_chao.png` | 64x60 | 1 | fixo | não | 0, 0 | - |
| `assets/cenario/cenario_mare.png` | 256x400 | 4 | 6 | sim | 0, 400 | - |
| `assets/colossos/colosso_1_emparedado_parado.png` | 192x160 | 4 | 6 | sim | 96, 160 | ponto fraco: 87, 99, 19, 19 |
| `assets/colossos/colosso_1_emparedado_aviso.png` | 192x160 | 3 | 6 | não | 96, 160 | ponto fraco: 87, 99, 19, 19 |
| `assets/colossos/colosso_1_emparedado_dano.png` | 192x160 | 2 | 12 | não | 96, 160 | ponto fraco: 87, 99, 19, 19 |
| `assets/colossos/colosso_2_arrastao_parado.png` | 384x80 | 4 | 6 | sim | 192, 80 | ponto fraco: 364, 16, 13, 17 |
| `assets/colossos/colosso_2_arrastao_aviso.png` | 384x80 | 3 | 6 | não | 192, 80 | ponto fraco: 364, 16, 13, 17 |
| `assets/colossos/colosso_2_arrastao_dano.png` | 384x80 | 2 | 12 | não | 192, 80 | ponto fraco: 364, 16, 13, 17 |
| `assets/colossos/colosso_3_rasga_chao_parado.png` | 192x112 | 4 | 6 | sim | 96, 112 | ponto fraco: 55, 66, 19, 18 |
| `assets/colossos/colosso_3_rasga_chao_aviso.png` | 192x112 | 3 | 6 | não | 96, 112 | ponto fraco: 55, 66, 19, 18 |
| `assets/colossos/colosso_3_rasga_chao_dano.png` | 192x112 | 2 | 12 | não | 96, 112 | ponto fraco: 55, 66, 19, 18 |
| `assets/colossos/colosso_4_espectro_velado_parado.png` | 112x192 | 4 | 6 | sim | 56, 192 | ponto fraco: 47, 17, 19, 25 |
| `assets/colossos/colosso_4_espectro_velado_aviso.png` | 112x192 | 3 | 6 | não | 56, 192 | ponto fraco: 47, 17, 19, 25 |
| `assets/colossos/colosso_4_espectro_velado_dano.png` | 112x192 | 2 | 12 | não | 56, 192 | ponto fraco: 47, 17, 19, 25 |
| `assets/colossos/colosso_5_tecela_de_agulhas_parado.png` | 224x160 | 4 | 6 | sim | 112, 160 | ponto fraco: 103, 71, 19, 21 |
| `assets/colossos/colosso_5_tecela_de_agulhas_aviso.png` | 224x160 | 3 | 6 | não | 112, 160 | ponto fraco: 103, 71, 19, 21 |
| `assets/colossos/colosso_5_tecela_de_agulhas_dano.png` | 224x160 | 2 | 12 | não | 112, 160 | ponto fraco: 103, 71, 19, 21 |
| `assets/colossos/colosso_6_acorrentado_parado.png` | 256x192 | 4 | 6 | sim | 128, 192 | ponto fraco: 66, 88, 15, 18; 96, 72, 15, 18 ... |
| `assets/colossos/colosso_6_acorrentado_aviso.png` | 256x192 | 3 | 6 | não | 128, 192 | ponto fraco: 66, 88, 15, 18; 96, 72, 15, 18 ... |
| `assets/colossos/colosso_6_acorrentado_dano.png` | 256x192 | 2 | 12 | não | 128, 192 | ponto fraco: 66, 88, 15, 18; 96, 72, 15, 18 ... |
| `assets/colossos/colosso_7_arremessador_parado.png` | 256x192 | 4 | 6 | sim | 128, 192 | ponto fraco: 124, 118, 37, 29 |
| `assets/colossos/colosso_7_arremessador_aviso.png` | 256x192 | 3 | 6 | não | 128, 192 | ponto fraco: 124, 118, 37, 29 |
| `assets/colossos/colosso_7_arremessador_dano.png` | 256x192 | 2 | 12 | não | 128, 192 | ponto fraco: 124, 118, 37, 29 |
| `assets/colossos/colosso_6_acorrentado_cadeados.png` | 256x192 | 9 | fixo | não | 128, 192 | ponto fraco: 66, 88, 15, 18; 96, 72, 15, 18 ... |
| `assets/colossos/colosso_7_arremessador_pedra.png` | 24x24 | 4 | 12 | sim | 12, 12 | 4, 4, 16, 16 |
| `assets/ui/poderes/poder_explosao.png` | 64x64 | 1 | fixo | não | 32, 32 | - |
| `assets/ui/poderes/poder_motor.png` | 64x64 | 1 | fixo | não | 32, 32 | - |
| `assets/ui/poderes/poder_dash_agua.png` | 64x64 | 1 | fixo | não | 32, 32 | - |
| `assets/ui/poderes/poder_furia.png` | 64x64 | 1 | fixo | não | 32, 32 | - |
| `assets/ui/poderes/poder_raio.png` | 64x64 | 1 | fixo | não | 32, 32 | - |
| `assets/ui/poderes/poder_visao.png` | 64x64 | 1 | fixo | não | 32, 32 | - |
| `assets/ui/poderes/poder_infinito.png` | 64x64 | 1 | fixo | não | 32, 32 | - |
| `assets/icones/app_icone_192.png` | 192x192 | 1 | fixo | não | 0, 0 | - |
| `assets/icones/app_icone_512.png` | 512x512 | 1 | fixo | não | 0, 0 | - |

## 12. Como regenerar

```bash
python3 tools/gerar_arte.py   # precisa de Python 3 e Pillow
```

O script recria `assets/`, `assets/manifest.json`, `docs/arte.md` e as prévias em `preview/`. A pasta `preview/` serve só para a aprovação e não precisa entrar no repositório.

## 13. Integração (lembretes para o código)

- Ao adicionar os PNGs ao `sw.js`, troque o nome do cache (por exemplo, `rin-v4`).
- Carregue as imagens uma vez e desenhe com `drawImage(img, i*w, 0, w, h, x, y, w, h)`.
- Não use o tamanho do PNG como caixa de colisão. Use as caixas sugeridas e reteste o pulo e o abaixar.
