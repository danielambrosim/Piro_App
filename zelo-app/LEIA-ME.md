# Zelo — Fase 1 (webcam + rosto)

Assistente de bem-estar com personagem original: um robô-lanterna de um olho só.
**Demonstração. Não substitui avaliação profissional.**

## Como rodar

```powershell
cd zelo-app
npm install   # instala Electron e MediaPipe e copia wasm + modelo para renderer/vendor/
npm start
```

O `npm install` é o único passo que usa internet: ele baixa o Electron, o pacote
`@mediapipe/tasks-vision` e o modelo `face_landmarker.task` (~3,7 MB, do servidor oficial do MediaPipe).
Depois disso o app roda sem rede.

Testes da conversa (faixas 1–10, fluxo, pausa sem rosto):

```powershell
npm test
```

## O que mudou nesta fase

- Projeto criado do zero: `main.js`, `renderer/index.html`, `renderer/css/style.css`,
  `renderer/js/{main,camera,face,zelo,dialog,speech,bridge}.js` (ES modules, JS puro).
- **Câmera real** (`camera.js`): 640x480, câmera frontal. Mostra uma mensagem para cada caso: permissão negada,
  nenhuma câmera ou câmera em uso. "Desligar câmera" chama `track.stop()` e a luz da webcam apaga.
- **Rosto** (`face.js`): MediaPipe Face Landmarker local (VIDEO, 1 rosto, blendshapes). Emite
  `faceFound`, `faceLost` e `blendshapes` suavizados por média móvel de 8 frames. Calcula só três sinais:
  sorriso, sobrancelha franzida e boca aberta. Usa GPU e, se não houver, CPU.
- **Painel da câmera**: vídeo ao vivo espelhado, oval-guia (fica verde com rosto), cantos e linha de scan.
  Durante o scan, desenha alguns pontos do rosto.
- **Conversa** (`dialog.js`): IDLE → rosto por ~1 s → GREETING → SCANNING (2,5 s) → ASK_PAIN → ANSWERED →
  ADVICE → IDLE. Sem rosto por mais de 3 s durante a conversa, o Zelo pausa e pede para você voltar.
  Ao voltar, retoma de onde parou. Faixas: 1–3 leve, 4–6 moderada, 7–10 alta (a alta sempre recomenda
  procurar um profissional de saúde). Todos os textos ficam no objeto `TEXT`.
- **Zelo** (`zelo.js` + CSS): estados idle, scan, curious, happy, worried e speaking, com transições suaves.
  Com `prefers-reduced-motion`, as animações são desligadas.
- **Fala** (`speech.js`): `speechSynthesis` em pt-BR, com preferência por voz instalada no PC.
  O botão de mudo para a fala, e trocar de estado cancela a fala em andamento. Sem voz em português,
  o Zelo responde só em texto e mostra um aviso.
- **Ponte** (`bridge.js`): monta `{ state, face, pain }` e faz `console.log` quando muda. Fica pronta para o ESP32 na Fase 2.
- **Debug**: `Ctrl+D` mostra os botões dos 6 estados e os valores ao vivo.

## Check-in de bem-estar (novo)

Quando o scan sugere **pouca energia** (pálpebras caídas, bocejo) ou **desânimo** (cantos da boca para baixo,
sobrancelha interna levantada, sem sorriso) em pelo menos 60% dos frames, o Zelo **só pergunta**, uma vez
por sessão de câmera: "Pode ser impressão minha… Quer conversar um pouco?"

- **Agora não** → segue para a escala de dor normal.
- **Quero conversar** → 4 perguntas com botões (humor, sono, energia, apoio) → texto livre opcional →
  resumo do que a pessoa marcou + sugestões simples → pergunta suave sobre o corpo
  (Bem / Com cansaço / Com alguma dor / Com mal-estar) → escala de dor só se houver dor.
- O resumo **não dá nota nem rótulo** (nada de "depressão", "ansiedade" etc.). Sempre termina com o CVV (188).
  Respostas mais pesadas recomendam psicólogo, médico ou UBS.
- **Texto livre**: só é verificado contra palavras de risco e depois descartado (não é guardado, registrado nem enviado).
  Com palavra de risco → tela de apoio com CVV 188, SAMU 192 e a sugestão de chamar alguém de confiança.
- Enquanto a pessoa escreve ou lê o resumo, sair da câmera **não pausa** a conversa.
- A ponte (`bridge.js`) recebe só sorriso, sobrancelha franzida e boca aberta; sinais de humor não saem do app.
- **Limiares** (`expressionSignal` em `dialog.js`). Calibração com 1 rosto (14/12/2026):
  olhos fechando 0,34 neutro → 0,60 semicerrado (limiar 0,45 ok); sorriso 0,91 sorrindo.
  O sinal de **desânimo quase não dispara**: boca p/ baixo ficou 0 e sobrancelha interna ≤ 0,16 (limiar 0,35).
  Não foi baixado com base em 1 pessoa só; precisa de mais rostos antes de qualquer uso real.
- Para testar sem precisar parecer cansado: `Ctrl+D` → "forçar check-in no próximo scan".

## Privacidade e limites

- Toda a imagem é processada no computador. Nenhum frame é gravado nem enviado.
- O `main.js` bloqueia qualquer requisição que não seja de arquivo local e registra `[rede-bloqueada]` no terminal.
  A CSP do `index.html` também bloqueia conexões externas.
- O MediaPipe tenta enviar telemetria de uso para `odml.pa.googleapis.com`. Essa chamada é **bloqueada** pela CSP
  (aparece um aviso no console) e não envia imagem.
- Expressão facial nunca vira conclusão de saúde. O app não mede febre, pressão nem saturação e não faz diagnóstico.

## Como testar cada critério

| Critério | Como conferir |
|---|---|
| Abre e usa a câmera | `npm start` → leia o aviso → "Ligar câmera". |
| Rosto em < 1 s | Fique na frente da câmera: o status muda para "Rosto detectado" e o oval fica verde. Saia da frente: o status volta para "Procurando rosto…" sem erro no terminal. |
| 6 estados sem pulo | `Ctrl+D` → clique em cada estado. |
| Escala 1–10 | Teste 2, 5 e 9 → conselho leve, moderado e alto (este último recomenda procurar profissional). `npm test` cobre os 10 valores. |
| Fala pt-BR e mudo | Ouça a saudação. Clique em "Som ligado" para mudar para "Som desligado": a fala para na hora. |
| Luz da webcam | "Desligar câmera" → a luz apaga e o terminal mostra `[camera] trilhas paradas: ended`. |
| Offline | Desligue o Wi-Fi/cabo e rode `npm start`: tudo funciona igual. Sem mexer na rede do PC: `npx electron . --proxy-server=127.0.0.1:9` (proxy morto). |
| Ponte | O terminal mostra linhas `[bridge] {...}` a cada mudança de estado. |

## Resultado dos testes na janela real (14/12/2026)

Tudo passou: faixa alta (8), mudo (fala seguinte fica muda), `Ctrl+D` com os 6 estados, `prefers-reduced-motion`
(0 animações), tela de crise, pergunta do corpo, luz da webcam apagando, conversa completa sem rede (proxy morto)
e convite ao check-in disparando sem forçar. Rosto detectado em 0,5 s com o modelo carregado (2,5 s no primeiro uso,
incluindo carregar o modelo).

Bug corrigido: depois do convite ao check-in, a escala de dor dizia "Que bom ver esse sorriso". Teste novo cobre isso (12 testes).

## Acessibilidade (Etapa 2)

Auditoria WCAG 2.1 AA em `../AUDITORIA-A11Y.md`. Mudanças: layout em uma coluna rolável com zoom alto (o aviso fixo
nunca fica coberto), contorno dos controles com contraste 3,6:1, escala lida como "Dor N de 10", foco do teclado
nunca se perde, erro de câmera anunciado, botões com 44 px de altura e "Zelo" como título `<h1>`.

## Novo visual (Etapa 3)

- **Personagem:** o Zelo virou um bichinho creme em gota, com olho único grande, antenas de luz âmbar, bracinhos,
  pezinhos e bochechas que acendem quando ele fica feliz. Os 6 estados continuam com as mesmas classes (`zelo-*`).
  Feliz = olho "^"; preocupado = pálpebra inclinada e antenas caídas; olhando = anel e íris correndo;
  falando = antenas pulsando e ondas de som.
- **Tema claro:** fundo `#f6f3ee`, painéis brancos, texto `#2b2b33`, âmbar `#f4a340`, foco `#1f6f8b`, cantos de 24 px.
  Todos os pares de cor passam no WCAG AA (texto ≥ 6:1, contornos ≥ 3,3:1).
- **Fonte:** Nunito (licença OFL), copiada para `renderer/vendor/fonts` pelo `npm install`. Nada vem da internet.
- Esboços das 3 cores em `../design/etapa3a-esbocos.html`; modelo 3D em `../hardware/zelo-portatil/`.

## Ficha inicial (Etapa 4a)

- Depois do scan, **todo mundo** responde "Como está seu corpo agora?". Quem não está bem responde mais
  perguntas com botões: onde incomoda (só dor e mal-estar), desde quando, água e comida.
- Dor segue para a escala 1–10; cansaço e mal-estar terminam num conselho. A ficha (`dialog.intake`) fica só na
  memória e é apagada no fim da conversa.
- Correção: clicar duas vezes em "Ligar câmera" abria duas câmeras e mostrava "câmera em uso". Agora o segundo
  clique espera o primeiro (`tests/camera.test.mjs`).
- Explicação simples do RAG e do código: `../docs/RAG-EXPLICADO.md`. Testes: `npm test` (16).
