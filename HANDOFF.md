# HANDOFF — Zelo (assistente de bem-estar)

> **Data:** 2026-12-14 · **Repositório:** https://github.com/danielambrosim/Piro_App
> **Para quem:** a próxima sessão do Claude Code (ou o Daniel).
> **Leia junto:** `ARQUITETURA.md` (como o sistema funciona) e `zelo-app/LEIA-ME.md` (como rodar e testar).

---

## 0. Como usar este documento

1. Leia as seções 1 a 4 para entender o projeto e as regras.
2. Rode a **Etapa 0** (seção 6) antes de mudar qualquer coisa.
3. Execute **uma etapa por vez**. Ao fim de cada etapa: rode os testes, teste na janela real, mostre o resultado
   e **pare para aprovação** antes da próxima.
4. Nunca declare pronto o que não foi testado na janela real. Diga o que passou, o que falhou e o que ficou pendente.
5. O prompt pronto para colar está na seção 11.

---

## 1. Objetivo

Construir o **Zelo**, um assistente de bem-estar com personagem **original**, em fases:

| Fase | O que é |
|---|---|
| **1 (feita)** | App de desktop (Electron). Webcam e detecção de rosto locais, conversa por estados, escala de dor 1–10, fala em pt-BR. |
| **1.5 (feita)** | Check-in de bem-estar: o Zelo nota sinais de cansaço ou desânimo e **pergunta** se a pessoa quer conversar. |
| **1.6 (próxima)** | Novo design, mais amigável e acolhedor (seção 7). |
| **1.7 (próxima)** | Ficha inicial física e emocional + orientações por **RAG** com fontes confiáveis (seção 8). |
| **2 (futura)** | Dispositivo com ESP32 mostrando o rosto do Zelo num display. |

**Limite de escopo:** demonstração educacional. **Não é dispositivo médico, não faz diagnóstico e não substitui profissional.**

---

## 2. Estado atual (verificado em 2026-12-14)

| Item | Estado | Como foi verificado |
|---|---|---|
| `npm install` / `npm start` | ✅ Funciona | Rodado; a janela abre sem erros |
| Webcam real 640x480 + erros (negada, ausente, em uso) | ✅ Feito | Câmera ligada com rosto real; mensagens de erro só revisadas no código |
| Detecção de rosto (MediaPipe local) | ✅ Funciona | "Rosto detectado" e oval verde na janela real |
| Conversa IDLE → … → ADVICE, pausa sem rosto | ✅ Funciona | Janela real + testes automáticos |
| Escala 1–10: leve e moderada | ✅ Janela real | 2 → leve, 5 → moderada |
| Escala 1–10: alta | ✅ Janela real | 8 → alta, com 192 |
| Voz pt-BR | ✅ Funciona | Achou "Microsoft Daniel - Portuguese (Brazil)" |
| Botão de mudo | ✅ Janela real | Fala seguinte fica muda; volta ao religar |
| Parar câmera libera a trilha | ✅ Funciona | Log `[camera] trilhas paradas: ended` |
| Luz da webcam apaga | ✅ Conferido pelo Daniel | — |
| Offline | ✅ Janela real | App com proxy morto (`--proxy-server=127.0.0.1:9`): modelo carregou e conversa completa |
| Check-in emocional (convite, 4 perguntas, texto, resumo) | ✅ Janela real | 12/12 testes passam |
| Convite ao check-in sem forçar | ✅ Cansaço dispara / ⚠️ desânimo quase não dispara | Calibração com 1 rosto (seção 9) |
| Tela de crise (CVV 188 / SAMU 192) e pergunta do corpo | ✅ Janela real | — |
| `Ctrl+D` com os 6 estados | ✅ Janela real | Transições passam por valores intermediários |
| `prefers-reduced-motion` | ✅ Emulado via DevTools | 0 animações ativas |
| Auditoria de acessibilidade | ✅ Feita (`AUDITORIA-A11Y.md`) | 9 problemas corrigidos; teclado testado na janela; NVDA pendente |
| Novo design amigável | ✅ Bichinho creme + tema claro (Etapa 3) | 6 estados e resumo conferidos na janela real; esboços em `design/` |
| RAG físico e psicológico | ❌ Não iniciado | Seção 8 |

---

## 3. Requisitos

### 3.1 Funcionais (já implementados — manter)

- **R1. Câmera:** `getUserMedia` 640x480, `facingMode: user`. Mensagens claras para permissão negada, câmera ausente e câmera em uso. Botão ligar/desligar que chama `track.stop()`.
- **R2. Rosto:** MediaPipe Face Landmarker (`runningMode: VIDEO`, `numFaces: 1`, `outputFaceBlendshapes: true`). Eventos `faceFound`, `faceLost` e `blendshapes` suavizados por média móvel. Arquivos wasm e modelo em `renderer/vendor/` (offline).
- **R3. Sinais:** sorriso, sobrancelha franzida, boca aberta, olhos fechando, boca para baixo, sobrancelha interna levantada. Servem **só** para decidir se o Zelo pergunta.
- **R4. Conversa:** IDLE → rosto ~1 s → GREETING → SCANNING (2–3 s) → ASK_PAIN → ANSWERED → ADVICE → IDLE. Sem rosto por mais de 3 s: pausa e pede para voltar.
- **R5. Escala de dor:** 1–3 leve, 4–6 moderada, 7–10 alta. A alta sempre recomenda profissional de saúde (e 192 se for forte e repentina).
- **R6. Check-in:** convite 1 vez por sessão quando o scan sugere cansaço ou desânimo; 4 perguntas por botões; texto opcional verificado só contra palavras de risco e descartado; resumo **sem nota nem rótulo**; sempre CVV 188; pergunta suave sobre o corpo.
- **R7. Personagem:** estados idle, scan, curious, happy, worried, speaking, sem pulo visual; respeita `prefers-reduced-motion`.
- **R8. Voz:** `speechSynthesis` pt-BR, prefere voz instalada, botão de mudo, cancela fala ao trocar de estado, plano B só em texto.
- **R9. Ponte:** `bridge.js` monta `{ state, face, pain }` e faz `console.log` (Fase 2). Sinais de humor **não** vão para a ponte.
- **R10. Debug:** `Ctrl+D` mostra os 6 estados, os sinais ao vivo e o botão "forçar check-in".
- **R11. Textos:** todo texto em PT-BR, num único objeto `TEXT` em `dialog.js`.

### 3.2 Não funcionais

- **N1.** JS puro com ES modules. Sem framework de UI.
- **N2.** Funciona sem internet depois do `npm install`.
- **N3.** Rosto detectado e status atualizado em menos de 1 s (com o modelo já carregado).
- **N4.** Perder o rosto nunca gera erro.
- **N5.** Acessibilidade WCAG 2.1 AA: contraste, teclado, foco visível, leitor de tela (`aria-live`).
- **N6.** Mudanças pequenas e verificáveis; não reescrever o que já funciona.

### 3.3 Regras invioláveis (ética, saúde e privacidade)

1. Processamento **local**. Não gravar nem enviar quadros, respostas ou texto. Nenhuma requisição de rede em runtime.
2. **Nunca** afirmar diagnóstico, febre, pressão, saturação ou pulso. Expressão facial nunca vira conclusão de saúde.
3. Nada de rótulos clínicos ("depressão", "ansiedade", "transtorno") nem pontuação de escalas clínicas para a pessoa.
4. Aviso fixo: **"Demonstração. Não substitui avaliação profissional."** e aviso antes de pedir a câmera.
5. Sinal de risco (texto ou respostas) → tela de apoio com **CVV 188** e **SAMU 192**. Esta regra vale mais do que qualquer outra lógica.
6. Sem rPPG, sem reconhecimento de voz.
7. **Personagem original.** Não usar nem imitar personagens protegidos (ver seção 7.3).
8. Dados de rosto e de humor são **dados sensíveis (LGPD)**. Qualquer uso público exige revisão jurídica.

---

## 4. Decisões já tomadas (não reabrir sem motivo)

| Decisão | Escolha | Por quê |
|---|---|---|
| Nome | **Zelo** (definitivo) | Pedido do Daniel |
| Relato emocional | Botões + texto livre opcional | Offline, previsível e sem IA de texto |
| Fim do check-in | Resumo + sugestões, sem escala validada (PHQ/GAD) | Evita parecer diagnóstico |
| Gatilho | Só perguntar, 1 vez por sessão | Não ser invasivo |
| Servir arquivos | Protocolo `app://` | `file://` não permite `fetch` do wasm |
| Pasta `vendor/` | Fora do Git, gerada pelo `postinstall` | Mantém o repositório leve |
| Design do personagem | **Bichinho de bolso** (2026-12-14): corpo em gota **creme** (cor escolhida na Etapa 3a; menta descartada por lembrar o Mike Wazowski), olho único grande, orelhas-antena âmbar, bracinhos e pezinhos | Escolha do Daniel; modelo 3D em `hardware/zelo-portatil/`. A Etapa 3 deve levar este visual para o app |

---

## 5. Comandos

```powershell
cd zelo-app
npm install   # instala e copia wasm + modelo para renderer/vendor (única etapa com internet)
npm test      # 12 testes da conversa
npm start     # abre o app
```

Debug: `Ctrl+D` na janela. Logs do app aparecem no terminal (`[bridge]`, `[camera]`, `[rede-bloqueada]`).

---

## 6. Roteiro passo a passo

> Cada etapa tem **entrega**, **teste** e **critério de pronto**. Termine, mostre e **pare** antes da próxima.

### Etapa 0 — Conferir o ponto de partida (≈10 min)
- **Fazer:** `npm install`, `npm test`, `npm start`. Ligar a câmera.
- **Pronto quando:** 12/12 testes passam e a janela mostra "Rosto detectado".

### Etapa 1 — Fechar pendências da Fase 1 ✅ feita em 2026-12-14
1. Testar na janela: faixa alta (7–10), mudo, `Ctrl+D` com os 6 estados, tela de crise, pergunta do corpo.
2. Teste offline: desligar Wi-Fi e cabo, `npm start`, conversa completa.
3. Conferir a olho que a luz da webcam apaga.
4. Calibrar limiares (`expressionSignal` em `dialog.js`) com o painel `Ctrl+D`: anotar valores com rosto neutro, sorrindo, olhos semicerrados e boca para baixo.
- **Pronto quando:** tabela da seção 2 sem ⚠️ (ou com o motivo registrado).

### Etapa 2 — Auditoria de acessibilidade ✅ feita em 2026-12-14
- **Fazer:** contraste de todos os pares de cor (mínimo 4,5:1 para texto), percurso só com Tab/Shift+Tab/Enter, foco visível em tudo, `aria-live` no balão, rótulos dos botões da escala ("Dor 1 de 10"), alvo de toque ≥ 44 px.
- **Pronto quando:** relatório com problema, impacto e correção; correções aplicadas e testadas.

### Etapa 3 — Novo design amigável ✅ feita em 2026-12-14 (bichinho creme)
Detalhes na seção 7.
1. **3a. Esboço:** 2 ou 3 propostas do novo rosto e corpo em SVG estático (arquivo separado, sem mexer no app). Daniel escolhe.
2. **3b. Tema:** aplicar paleta, tipografia e formas na interface (tema claro por padrão, escuro opcional).
3. **3c. Personagem:** trocar o SVG no app mantendo os 6 estados, as transições e o `prefers-reduced-motion`.
- **Pronto quando:** os 6 estados trocam sem pulo, contraste AA mantido e testes passando.

### Etapa 4 — Ficha inicial + RAG (≈1–2 dias, em 5 passos com aprovação)
Detalhes na seção 8.
1. **4a.** ✅ (2026-12-14) Ficha inicial para todo mundo: corpo → onde/desde quando/água/comida, em `dialog.intake`, apagada no fim. Guia simples em `docs/RAG-EXPLICADO.md`.
2. **4b.** Sinais de alerta em regras fixas (`redflags.js`) com testes.
3. **4c.** Base de conhecimento curada (`knowledge/`) com fonte, data e licença de cada trecho.
4. **4d.** Busca local (BM25 primeiro) e orientações com fonte no resumo.
5. **4e.** Avaliação: conjunto de perguntas de teste e checagem de que nenhuma resposta vira diagnóstico.

### Etapa 5 — Fase 2 (ESP32) — só planejar
- Decidir: ESP32 só como display (visão no PC, via `bridge.js` + Serial/Wi-Fi local) **ou** ESP32-S3 com câmera (ESP-WHO).
- Recomendação: **display + PC**, porque reaproveita toda a Fase 1.

---

## 7. Especificação do novo design (Etapa 3)

### 7.1 Referência e o que tirar dela

A imagem de referência enviada pelo Daniel é o rosto de um robô de cuidados conhecido de animação
(personagem protegido da Disney): cabeça oval branca, rosto mínimo, traço preto simples.
**Usar só os princípios, nunca o desenho:**

| Princípio a usar | Como aplicar no Zelo |
|---|---|
| Forma macia, sem cantos | Corpo de lanterna com cantos bem arredondados, sem peças pontudas |
| Rosto mínimo | Poucos elementos: o olho único do Zelo e, no máximo, uma luz de "bochecha" |
| Cor clara e calma | Branco quente e creme com detalhe âmbar (a luz da lanterna) |
| Expressão por gestos pequenos | Piscar lento, olho que sobe ou desce, brilho que respira |
| Contorno fino e escuro | Traço cinza-grafite suave, espessura uniforme |

### 7.2 Proposta do Zelo amigável

- **Identidade que não muda:** robô-lanterna de **um olho só**. É isso que torna o Zelo original.
- **Corpo:** cápsula vertical creme (`#FFF8EE`), alça arredondada em cima, base mais larga em baixo; sombra suave.
- **Olho:** círculo grande com íris âmbar (`#F4A340`), pupila grafite e um brilho branco; pálpebra superior macia para os estados.
- **Detalhes:** duas pequenas luzes rosadas nas laterais do olho que acendem no estado `happy`.
- **Paleta:** fundo `#F6F3EE`, painel `#FFFFFF`, texto `#2B2B33`, primário `#F4A340`, apoio `#7FC8B8` (menta), alerta `#D9534F`.
  Validar contraste AA de cada combinação.
- **Tipografia:** fonte arredondada com licença livre (ex.: Nunito, OFL), **arquivo local** em `vendor/fonts/` (sem rede).
- **Interface:** cantos 20–24 px, botões grandes (≥ 44 px), muito respiro, sombras leves, frases curtas e gentis.
- **Movimento:** respiração lenta do brilho (4–6 s), piscar a cada 5–8 s, transições de 300–450 ms; tudo desligado com `prefers-reduced-motion`.

### 7.3 Proibido (para não imitar personagem protegido)

- Rosto com **dois pontos pretos ligados por uma linha**.
- Corpo inflável branco em forma de balão ou boneco de vinil.
- Nome, falas, frases de efeito ou cores de qualquer personagem existente.
- Antes de aprovar, perguntar: "alguém que vê o Zelo pensaria em outro personagem?". Se sim, refazer.

---

## 8. Especificação da ficha inicial + RAG (Etapa 4)

### 8.1 O que "RAG" significa aqui

RAG = **buscar trechos relevantes numa base de conhecimento curada e mostrar com a fonte**.
**Não é treinar um modelo**, e o sistema não aprende com os dados da pessoa.
O objetivo é entender a **situação inicial** da pessoa (ficha) e oferecer **orientações gerais confiáveis**, nunca um diagnóstico.

### 8.2 Ficha inicial (intake) — por botões

| Bloco | Perguntas (exemplos) |
|---|---|
| Físico | Sente dor? Onde (cabeça, peito, barriga, costas, membros)? Há quanto tempo (hoje, dias, semanas)? Dormiu bem? Bebeu água? Comeu hoje? Fez alguma atividade? |
| Emocional | Humor, energia, sono, apoio (já existem no check-in), interesse pelas coisas do dia, nível de estresse (pouco / médio / muito) |
| Sinais de alerta | Dor no peito, falta de ar, desmaio, confusão, sangramento forte, pensamento de se machucar |

As respostas formam um objeto local (`intake`) que **não é salvo** e some ao fim da conversa.

### 8.3 Arquitetura do RAG (offline)

```text
intake (respostas)
   │
   ├─► redflags.js  ── regras fixas ──► ALERTA (192 / 188 / pronto-socorro)   ← sempre primeiro
   │
   └─► queryBuilder ──► retriever.js ──► top 3 trechos ──► resumo com "Fonte: …"
                             ▲
                     knowledge/ (JSON)
                     { id, tema, texto, fonte, url, data, licenca }
```

1. **Base (`knowledge/`):** trechos curtos em PT-BR de fontes públicas e confiáveis, por exemplo Ministério da Saúde,
   OMS/OPAS, Biblioteca Virtual em Saúde e CVV. Cada trecho tem fonte, data e licença. Revisão humana antes de entrar.
2. **Busca, versão 1:** BM25 por palavras, em JS puro. Não precisa de modelo nem de rede.
3. **Busca, versão 2 (opcional):** embeddings locais (ex.: modelo multilíngue pequeno via transformers.js),
   arquivo do modelo em `vendor/`. Só se a v1 não bastar.
4. **Geração:** sem LLM no MVP. O texto final é **template + trechos recuperados + fonte**. Um LLM local fica para
   depois, com regras de segurança próprias.
5. **Sinais de alerta** nunca dependem da busca: são regras determinísticas testadas.

### 8.4 Critérios de pronto do RAG

- Toda orientação mostra a fonte.
- Nenhuma frase gerada contém diagnóstico, rótulo clínico ou dose de remédio (teste automático com lista de termos proibidos).
- Sinais de alerta disparam em 100% dos casos de teste.
- Funciona offline.
- Conjunto de avaliação com 20+ fichas de exemplo e o trecho esperado para cada uma.

---

## 9. Riscos e pontos abertos

| Risco | Mitigação |
|---|---|
| Ler emoção pelo rosto é impreciso | O Zelo só pergunta; a pessoa decide; limiares calibrados e documentados |
| Parecer diagnóstico | Sem rótulos, sem notas, sempre "procure um profissional" |
| Pessoa em crise | Palavras de risco + respostas graves → tela de apoio (188 / 192) |
| Base RAG com informação errada ou velha | Fontes oficiais, data em cada trecho, revisão humana |
| LGPD (biometria e saúde) | Nada salvo nem enviado; revisão jurídica antes de qualquer uso público |
| Semelhança com personagem protegido | Regras da seção 7.3 e checagem antes de aprovar |

Em aberto: o sinal de desânimo (`mouthDown` > 0,25 ou `browInnerUp` > 0,35) não disparou com o rosto do Daniel (máx. 0 e 0,16); calibrar com mais pessoas antes de mudar. O tema escuro continua como opção? Quantas fontes entram na primeira versão da base?

---

## 10. Arquivos principais

| Arquivo | Função |
|---|---|
| `ARQUITETURA.md` | Diagramas e explicação do sistema |
| `AUDITORIA-A11Y.md` | Auditoria WCAG 2.1 AA (Etapa 2) |
| `zelo-app/main.js` | Janela, protocolo `app://`, permissões, bloqueio de rede |
| `zelo-app/renderer/js/dialog.js` | Máquina de estados, textos (`TEXT`), check-in, risco, resumo |
| `zelo-app/renderer/js/face.js` | MediaPipe e sinais de expressão |
| `zelo-app/renderer/js/main.js` | Orquestração e eventos da interface |
| `zelo-app/tests/dialog.test.mjs` | 12 testes |
| `zelo-app/LEIA-ME.md` | Como rodar, testar e o que mudou |

---

## 11. Prompt pronto para a nova sessão

```text
Projeto Zelo (assistente de bem-estar, personagem original: robô-lanterna de um olho só).
Repositório clonado em ./ (app em ./zelo-app). Leia primeiro HANDOFF.md e ARQUITETURA.md.

Regras: siga a seção 3.3 do HANDOFF (inviolável). Menor mudança que resolve. Não reescreva o que funciona.
Trabalhe UMA etapa por vez (seção 6): faça, rode npm test, teste na janela real, mostre o resultado e PARE
para eu aprovar antes da próxima. Antes de codar uma etapa, mostre o plano dela em poucos passos.

Comece pela Etapa 0 e me diga o que aconteceu.
Ao terminar cada etapa: o que passou, o que falhou e o que ficou pendente — sem declarar pronto o que não
foi testado na janela real.
```
