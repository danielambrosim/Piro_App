# Arquitetura — Zelo

Zelo é um assistente de bem-estar para desktop (Electron). Ele vê se há uma pessoa na frente da câmera,
conversa com ela em PT-BR e oferece orientações gerais. **Não é dispositivo médico e não faz diagnóstico.**

Este documento explica como o projeto funciona hoje e onde as próximas peças (novo design e RAG) se encaixam.

---

## 1. Visão geral em uma frase por camada

| Camada | O que faz | Onde fica |
|---|---|---|
| Processo principal (Electron) | Abre a janela, serve os arquivos locais, libera só a câmera, bloqueia rede | `zelo-app/main.js` |
| Interface | Painel do Zelo (personagem, fala, botões) e painel da câmera | `zelo-app/renderer/index.html`, `css/style.css` |
| Orquestração | Liga todos os módulos e os eventos da tela | `renderer/js/main.js` |
| Câmera | Liga/desliga a webcam e traduz erros | `renderer/js/camera.js` |
| Visão | Detecta rosto e expressões (MediaPipe, local) | `renderer/js/face.js` + `renderer/vendor/` |
| Conversa | Máquina de estados, textos, regras de risco | `renderer/js/dialog.js` |
| Personagem | Troca a expressão do Zelo (6 estados) | `renderer/js/zelo.js` + CSS |
| Voz | Fala em pt-BR com voz do sistema | `renderer/js/speech.js` |
| Ponte | Pacote `{ state, face, pain }` para o ESP32 (Fase 2) | `renderer/js/bridge.js` |
| Testes | Conversa, faixas de dor, check-in, risco | `zelo-app/tests/dialog.test.mjs` |

---

## 2. Componentes

```mermaid
flowchart LR
  subgraph Main["Processo principal (main.js)"]
    P["Protocolo app://<br/>serve renderer/"]
    G["Permissões: só câmera"]
    N["Bloqueio de rede<br/>(só arquivos locais)"]
  end

  subgraph R["Renderer (janela)"]
    M["main.js<br/>orquestração"]
    C["camera.js"]
    F["face.js<br/>MediaPipe local"]
    D["dialog.js<br/>máquina de estados"]
    Z["zelo.js<br/>personagem"]
    S["speech.js<br/>voz pt-BR"]
    B["bridge.js<br/>stub ESP32"]
    UI["index.html + style.css"]
  end

  Cam[(Webcam)] --> C --> F
  F -- "faceFound / faceLost<br/>blendshapes" --> M
  M --> D
  D -- "say / showChoices / showSummary" --> M
  M --> Z
  M --> S
  M --> UI
  M --> B
  Main --- R
```

**Regra de ouro:** `dialog.js` não toca no DOM. Ele recebe eventos (rosto apareceu, pessoa clicou) e
devolve pedidos para a interface (`ui.say`, `ui.showChoices`...). Por isso dá para testá-lo no Node sem janela.

---

## 3. Fluxo de dados de um quadro da câmera

```mermaid
sequenceDiagram
  participant W as Webcam
  participant F as face.js
  participant M as main.js
  participant D as dialog.js
  participant U as Tela / Zelo / Voz

  W->>F: quadro de vídeo (fica na memória, nunca é salvo)
  F->>F: Face Landmarker → 478 pontos + 52 blendshapes
  F->>F: média móvel de 8 quadros
  F->>M: faceFound / faceLost / blendshapes
  M->>D: faceFound() / expression(sinais)
  D->>M: ui.say(texto, humor), ui.showChoices(...)
  M->>U: atualiza balão, botões, estado do Zelo, fala
```

Sinais derivados (todos de 0 a 1): `smile`, `browFrown`, `mouthOpen`, `eyesClosed`, `mouthDown`, `browInnerUp`.
Eles **só decidem se o Zelo pergunta algo**. Nunca viram conclusão de saúde.

---

## 4. Máquina de estados da conversa

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> GREETING: rosto por ~1 s
  GREETING --> SCANNING: 3 s
  SCANNING --> ASK_PAIN: expressão neutra
  SCANNING --> OFFER_CHECKIN: pouca energia ou desânimo<br/>(1x por sessão)
  OFFER_CHECKIN --> ASK_PAIN: "Agora não"
  OFFER_CHECKIN --> CHECKIN: "Quero conversar"
  CHECKIN --> CHECKIN: 4 perguntas
  CHECKIN --> CHECKIN_TEXT
  CHECKIN_TEXT --> SUMMARY: texto sem risco
  CHECKIN_TEXT --> CRISIS: palavra de risco
  SUMMARY --> BODY
  BODY --> ASK_PAIN: "Com alguma dor"
  BODY --> CLOSING: bem / cansaço / mal-estar
  ASK_PAIN --> ANSWERED: escolhe 1–10
  ANSWERED --> ADVICE
  ADVICE --> IDLE
  CLOSING --> IDLE
  CRISIS --> IDLE: "Voltar ao início"
  note right of CRISIS: CVV 188 · SAMU 192
```

Qualquer estado de conversa (menos texto, resumo e crise) vai para `PAUSED` se o rosto some por mais de 3 s,
e volta para onde estava quando o rosto reaparece.

Faixas de dor: 1–3 leve, 4–6 moderada, 7–10 alta. A faixa alta sempre recomenda procurar um profissional de saúde.

---

## 5. Fronteiras de privacidade e segurança

```mermaid
flowchart TB
  subgraph PC["Computador da pessoa"]
    V["Vídeo da câmera"] --> FA["face.js"]
    T["Texto digitado"] --> RK["hasRisk()"] --> X["descartado"]
    FA --> SIG["sinais numéricos"]
  end
  SIG -. "só sorriso, franzido, boca aberta" .-> ESP["ESP32 (Fase 2)"]
  PC -. "BLOQUEADO" .-> NET["Internet"]
```

- **Camada 1, CSP no `index.html`:** só carrega e conecta com `'self'`.
- **Camada 2, `webRequest` no `main.js`:** cancela qualquer URL que não seja `app:`, `file:`, `data:` ou `blob:` e registra `[rede-bloqueada]`.
- **Camada 3, permissões:** só `media` (câmera) é liberada.
- **Telemetria do MediaPipe:** a chamada para `odml.pa.googleapis.com` é bloqueada pelas camadas 1 e 2. Não envia imagem.
- **Nada é gravado:** nem quadros, nem respostas, nem texto.

---

## 6. Onde entram as próximas peças

```mermaid
flowchart LR
  subgraph Hoje
    D["dialog.js"] --> SUM["buildSummary()<br/>sugestões fixas"]
  end
  subgraph Etapa_RAG["Etapa RAG (planejada)"]
    I["intake.js<br/>ficha inicial física + emocional"] --> Q["consulta"]
    Q --> RET["retriever.js<br/>busca local"]
    KB[("knowledge/<br/>base curada PT-BR<br/>com fonte e data")] --> RET
    RET --> RF["redflags.js<br/>regras fixas: 192 / 188"]
    RF --> OUT["orientações com fonte"]
  end
  D -. substitui sugestões fixas .-> OUT
```

- **RAG** aqui significa *buscar trechos numa base curada* e mostrar com a fonte. **Não é treinar um modelo**
  e não gera diagnóstico.
- **Sinais de alerta** (dor no peito, falta de ar, risco à vida) ficam em regras fixas, fora da busca, e sempre vencem.
- Os detalhes, a ordem e os critérios de cada etapa estão no `HANDOFF.md`.

---

## 7. Mapa de arquivos

```text
Zelo/
├── ARQUITETURA.md          ← este arquivo
├── HANDOFF.md              ← estado, requisitos e próximos passos
├── README.md
└── zelo-app/
    ├── main.js             ← processo principal (janela, protocolo, bloqueios)
    ├── package.json        ← npm start, npm test, postinstall
    ├── LEIA-ME.md          ← como rodar e testar
    ├── scripts/copy-vendor.js
    ├── tests/dialog.test.mjs
    └── renderer/
        ├── index.html
        ├── css/style.css
        ├── js/{main,camera,face,zelo,dialog,speech,bridge}.js
        └── vendor/         ← gerado no npm install (não vai para o Git)
```
