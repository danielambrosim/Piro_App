# Auditoria de acessibilidade: Zelo (Etapa 2)

**Padrão:** WCAG 2.1 AA, mais os alvos de 44 px pedidos no HANDOFF. **Data:** 2026-12-14
**Como foi feita:** na janela real do Electron via DevTools: contraste calculado para cada par de cor, Tab real
(`Input.dispatchKeyEvent`), zoom de 200 % simulado (viewport 590×380) e leitura dos nomes acessíveis.
Ainda não foi testado com leitor de tela de verdade (NVDA).

## Resumo

**Problemas achados:** 9 | **Críticos:** 1 | **Maiores:** 4 | **Menores:** 4 (todos corrigidos)

| # | Problema | Critério WCAG | Severidade | Correção aplicada |
|---|---|---|---|---|
| 1 | Com zoom de 200 % (ou janela estreita) a câmera cobria o Zelo e o **aviso fixo** "Demonstração…" | 1.4.10 Reflow | 🔴 Crítico | Uma coluna que rola (`grid-auto-rows: max-content; overflow-y: auto`) |
| 2 | Contorno da caixa de texto com contraste de 1,4:1 | 1.4.11 Contraste não textual | 🟡 Maior | Novo token `--line-strong: #64748f` (3,6:1 sobre o painel) |
| 3 | Botões da escala lidos só como "1", "2"… | 2.4.6 / 4.1.2 | 🟡 Maior | `aria-label="Dor N de 10"` |
| 4 | Quando o botão com foco some (ex.: "Ligar câmera"), o teclado ia parar no início da página | 2.4.3 Ordem do foco | 🟡 Maior | Se o foco se perder, ele vai para a escala de dor ou para "Conversar de novo" |
| 5 | Erro de câmera não era anunciado | 4.1.3 Mensagens de status | 🟡 Maior | `role="alert"` no texto de erro e foco em "Tentar de novo" |
| 6 | Botão de mudo com `aria-pressed` e texto que também muda: o leitor diria "Som desligado, pressionado" | 4.1.2 | 🟢 Menor | `aria-pressed` removido; o texto já diz o estado |
| 7 | Botões com 41 px de altura | 2.5.5 (AAA, pedido no HANDOFF) | 🟢 Menor | `min-height: 44px` em `.btn` |
| 8 | Página sem título de nível 1 | 1.3.1 | 🟢 Menor | A marca "Zelo" virou `<h1>` (mesmo visual) |
| 9 | Vídeo sem nome e canvas decorativo exposto | 1.1.1 | 🟢 Menor | `aria-label` no vídeo e `aria-hidden` no canvas |

Os botões do modo debug (`Ctrl+D`, 32 px) ficaram de fora de propósito: são ferramenta de desenvolvimento.

## Contraste de cores

| Elemento | Frente | Fundo | Razão | Mínimo | Passa? |
|---|---|---|---|---|---|
| Texto principal / painel | `#e8edf5` | `#141d2c` | 14,4:1 | 4,5:1 | ✅ |
| Texto do balão | `#e8edf5` | `#1a2537` | 13,1:1 | 4,5:1 | ✅ |
| Texto secundário (status, legenda) | `#9aa8bf` | `#141d2c` | 7,0:1 | 4,5:1 | ✅ |
| Nota de voz / balão | `#9aa8bf` | `#1a2537` | 6,4:1 | 4,5:1 | ✅ |
| Botão primário | `#1a1205` | `#ffb547` | 10,6:1 | 4,5:1 | ✅ |
| Escala 1–3 / 4–6 / 7–10 | `#0d1420` | verde / amarelo / vermelho | 10,6 / 11,1 / 6,7:1 | 4,5:1 | ✅ |
| Erro da câmera | `#fecaca` | `#070b12` | 13,6:1 | 4,5:1 | ✅ |
| Aviso fixo | `#fde68a` | `#2a2111` | 12,7:1 | 4,5:1 | ✅ |
| Anel de foco ciano / painel | `#4fd8ff` | `#141d2c` | 10,2:1 | 3:1 | ✅ |
| Contorno de botão e caixa de texto (antes) | `#2a3750` | `#141d2c` | 1,4:1 | 3:1 | ❌ → corrigido |
| Contorno de botão e caixa de texto (depois) | `#64748f` | `#141d2c` | 3,6:1 | 3:1 | ✅ |

## Teclado

| Elemento | Ordem do Tab | Enter/Espaço | Anel de foco |
|---|---|---|---|
| Ligar/Desligar câmera (topo) | 1 | Liga/desliga | ✅ ciano |
| Som ligado/desligado | 2 | Alterna | ✅ |
| Ligar câmera (aviso) | 3 | Liga | ✅ |
| Opções do check-in | O foco vai para a 1ª opção ao aparecer | Escolhe | ✅ |
| Caixa de texto | O foco vai para ela ao aparecer | Enter faz quebra de linha; "Continuar" envia | ✅ |
| Escala de dor | Recebe o foco se ele tiver se perdido | Responde | ✅ |
| `Ctrl+D` | Atalho global | Mostra/esconde o debug | ✅ |

Não há armadilha de foco: não existe modal.

## Leitor de tela (pelos nomes acessíveis; NVDA não testado)

| Elemento | Anunciado como | Situação |
|---|---|---|
| Balão do Zelo | região `aria-live="polite"` | ✅ cada fala é lida |
| Status da câmera | `role="status"` | ✅ |
| Zelo (SVG) | "Zelo, robô-lanterna de um olho só", imagem | ✅ |
| Escala | grupo "Escala de dor de 1 a 10" → "Dor 5 de 10, botão" | ✅ depois da correção |
| Erro da câmera | alerta | ✅ depois da correção |

## Teste só com teclado (janela real, com rosto na câmera)

Tab ×3 → "Ligar câmera" → Enter → a escala aparece e o foco vai para "Dor 1 de 10" → Tab ×4 → "Dor 5 de 10" → Enter
→ conselho moderado e o foco vai para "Conversar de novo". Anel de foco visível em todos os passos. ✅

## Pendente

- Teste com NVDA (gratuito) para confirmar o que é anunciado.

## Tema claro (Etapa 3, 2026-12-14)

| Elemento | Frente | Fundo | Razão | Mínimo | Passa? |
|---|---|---|---|---|---|
| Texto / painel | `#2b2b33` | `#ffffff` | 14,0:1 | 4,5:1 | ✅ |
| Texto secundário / balão | `#5d5a66` | `#fbf5ec` | 6,2:1 | 4,5:1 | ✅ |
| Botão primário | `#2b2b33` | `#f4a340` | 6,8:1 | 4,5:1 | ✅ |
| Escala (verde / amarelo / vermelho) | `#2b2b33` | `#8fd9b0` / `#ffd36b` / `#ff9a8f` | 8,5 / 9,9 / 6,9:1 | 4,5:1 | ✅ |
| Aviso fixo | `#6b3f06` | `#fde9cf` | 7,6:1 | 4,5:1 | ✅ |
| Erro da câmera | `#9b2c24` | `#fffaf2` | 7,3:1 | 4,5:1 | ✅ |
| Contorno de controles | `#8a7a68` | `#ffffff` | 4,2:1 | 3:1 | ✅ |
| Anel de foco | `#1f6f8b` | `#ffffff` | 5,7:1 | 3:1 | ✅ |
