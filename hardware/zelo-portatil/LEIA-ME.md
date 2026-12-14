# Zelo de bolso: conceito de hardware (Fase 2)

> Conceito para protótipo. Medidas aproximadas. Demonstração: não substitui avaliação profissional.

## Ver o modelo 3D

```powershell
python -m http.server 5560 --directory .
```

Abra `http://localhost:5560` e escolha **Montado**, **Explodido** ou **Raio-X**. Clique numa peça para ver o que ela faz.

## Design escolhido: bichinho de bolso

- **Corpo em gota** creme fosco com bracinhos e pés pêssego (cerca de 60 × 66 × 36 mm), com pezinhos de borracha para ficar em pé na mesa.
- **Olho único grande**: o display redondo ocupa o rosto, com moldura creme. Bochechas rosadas acendem no estado `happy`.
- **Orelhas-antena** com pontas âmbar que brilham. É a herança de "lanterna" do Zelo.
- **Controles que viram gestos**: um carinho na cabeça confirma (OK), e os bracinhos são − e +.
- **Argola** atrás, para chaveiro ou mochila.
- Original de propósito: sem viseira preta, sem corpo de pílula amarela, sem óculos e sem dois olhos ligados por linha.

A versão anterior (lanterna com alça) continua em `lanterna.html` e `zelo-portatil.scad`, para comparar.
Funciona offline: o three.js está em `vendor/` (licença MIT).

## Dá para rodar num Arduino?

| Placa | Roda o Zelo? | Por quê |
|---|---|---|
| Arduino Uno/Nano (ATmega328) | ❌ Não | 2 KB de RAM: não tem câmera nem visão |
| **XIAO ESP32S3 Sense** (compatível com Arduino) | ✅ Com cortes | ESP32-S3 com 8 MB de PSRAM e câmera OV2640. Roda **detecção de rosto** (ESP-WHO / ESP-DL), mas não os 478 pontos e as expressões do MediaPipe |
| Raspberry Pi Zero 2 W / Pi 5 + câmera | ✅ Quase tudo | Roda MediaPipe em Python. Maior, gasta mais bateria e não é Arduino |

**Escolha deste modelo: XIAO ESP32S3 Sense.** É Arduino de verdade (Arduino IDE), cabe na mão (21×17,8 mm) e
já traz a câmera, o microfone, o microSD e o carregador de bateria.

## O que muda em relação ao app de PC

| Função do app | No portátil (ESP32-S3) |
|---|---|
| Ver se há rosto | ✅ Detecção de rosto na placa |
| Sorriso, cansaço e desânimo (blendshapes) | ❌ A placa não aguenta. O check-in passa a ser **oferecido por botão**, não pela expressão |
| Conversa (estados, escala 1–10, check-in, crise) | ✅ Mesma máquina de estados do `dialog.js`, reescrita em C++ |
| Voz pt-BR | ⚠️ Frases gravadas em arquivos no microSD (sem voz sintetizada) |
| Olho do Zelo e 6 estados | ✅ Display redondo GC9A01 |
| Respostas | ✅ 3 botões físicos (−, OK, +) |
| Privacidade | ✅ Tudo na placa. Wi-Fi desligado por padrão; nada é gravado |

**Alternativa sem perder recursos:** a placa só mostra o olho e lê os botões, e o PC faz a visão via `bridge.js`
(Serial ou Wi-Fi local). É a recomendação da Etapa 5 do HANDOFF, mas aí o Zelo deixa de ser portátil.

## Peças (BOM)

| Peça | Qtd | Observação |
|---|---|---|
| Seeed XIAO ESP32S3 Sense | 1 | Com câmera OV2640 |
| Display redondo 1,28" GC9A01 (240×240, SPI) | 1 | Área ativa Ø32,4 mm |
| Bateria LiPo 3,7 V 600 mAh (602535) | 1 | Com proteção; conector JST. Na versão lanterna: 1000 mAh (503450) |
| Amplificador I²S MAX98357A | 1 | |
| Alto-falante 20 mm, 8 Ω, 1 W | 1 | |
| Botões táteis 6×6 mm com capa | 3 | Cabeça (OK) e bracinhos (− e +) |
| Chave deslizante liga/desliga | 1 | Na linha da bateria |
| LEDs âmbar 2 mm | 2 | Nas pontas das antenas |
| LEDs rosa 2 mm | 2 | Atrás das bochechas |
| Parafusos M2×6 | 3 | |
| Cartão microSD | 1 | Frases gravadas |

## Ligações (sugestão; confira o pinout da sua placa)

| XIAO ESP32S3 | Liga em |
|---|---|
| D8 (SCK), D10 (MOSI) | GC9A01 SCL, SDA |
| D7 / D6 / D5 | GC9A01 CS / DC / RST |
| D0 / D1 / D2 | Bracinho −, cabeça (OK), bracinho + (para o GND, com pull-up interno) |
| D3 / D4 / D9 | MAX98357A BCLK / LRC / DIN |
| 3V3, GND | Display e amplificador |
| BAT+ / BAT− (embaixo da placa) | Bateria, passando pela chave |

O microSD e a câmera usam os pinos internos da placa de expansão Sense.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Modelo 3D interativo do bichinho (three.js local) |
| `zelo-bichinho.scad` | Carcaça do bichinho: `frente`, `tras`, `pe`, `antena` |
| `lanterna.html` | Versão anterior (lanterna com alça) |
| `zelo-portatil.scad` | Carcaça da versão lanterna: `frente`, `tras`, `base`, `aro` |
| `vendor/` | three.js r170 e os módulos OrbitControls e RoundedBoxGeometry (MIT) |

## Limites e próximos passos

- Os `.scad` **não foram renderizados** nesta máquina, porque o OpenSCAD não está instalado. Abra-os, confira e ajuste as medidas com as peças em mãos.
- O bichinho é apertado: display (Ø38,5), placa, bateria e alto-falante cabem no modelo 3D, mas a folga real só aparece na protoboard.
- A autonomia (cerca de 1,5 a 2 h com 600 mAh) é uma estimativa, não uma medição.
- Antes de imprimir: comprar as peças, medir e montar numa protoboard.
