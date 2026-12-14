# RAG explicado de um jeito simples (Etapa 4)

> Este guia cresce junto com a Etapa 4: cada parte nova do código ganha aqui uma explicação curtinha.

## 1. O que é RAG, numa frase

**RAG = procurar antes de responder.** Em vez de o Zelo "inventar" uma resposta, ele primeiro procura numa
caixa de cartões que um adulto revisou e depois responde usando o cartão certo, mostrando de onde ele veio.

A sigla vem do inglês *Retrieval-Augmented Generation*: buscar (*retrieval*) para melhorar (*augmented*) a
resposta (*generation*).

## 2. A história da biblioteca

Imagine que o Zelo é um amigo que trabalha numa biblioteca pequena.

1. **Você conta como está** (a *ficha*): "dormi pouco, minha cabeça dói desde hoje".
2. **O Zelo procura na estante** (a *busca*): ele olha os cartões e separa os 3 que mais combinam com o que
   você disse, como "dor de cabeça" e "sono".
3. **Ele lê o cartão para você** (a *resposta*): "Dormir pouco pode deixar a cabeça pesada. Beber água e
   descansar costuma ajudar." No pé do cartão vem escrito: *Fonte: Ministério da Saúde*.

Ele **não inventa** nada: só fala o que está nos cartões.

## 3. A regra de ouro: o alarme vem antes da biblioteca

Existem frases que não podem esperar a busca, como "dor no peito", "falta de ar" ou "pensei em me machucar".
Para essas, o Zelo tem um **alarme** que toca **antes** de ir à estante e mostra na hora: ligue 192 (SAMU) ou
188 (CVV).

O alarme é uma lista fixa de regras (`se X, então alerta`), e não uma busca. Assim ele nunca erra por "não
achar o cartão".

```text
ficha da pessoa
   │
   ├─► 🚨 alarme (regras fixas) ──► 192 / 188         ← sempre primeiro
   │
   └─► 📚 busca na estante ──► 3 cartões ──► resposta com "Fonte: …"
```

## 4. RAG não é treinar

| Treinar um modelo | RAG |
|---|---|
| Ensina o cérebro do robô com milhões de exemplos | Dá ao robô uma estante para consultar |
| Caro, demorado, difícil de corrigir | Para corrigir, você troca um cartão |
| O robô pode "lembrar errado" | O robô mostra o cartão e a fonte |

O Zelo **não aprende** com o que você conta. A ficha some quando a conversa acaba.

## 5. Onde cada parte vai morar no código

| Parte da história | Arquivo | Etapa |
|---|---|---|
| A ficha (perguntas com botões) | `renderer/js/dialog.js`, no objeto `TEXT.intake` | 4a |
| O alarme | `renderer/js/redflags.js` | 4b |
| A estante de cartões | `knowledge/*.json`, um cartão por trecho: `{ id, tema, texto, fonte, url, data }` | 4c |
| A busca | `renderer/js/retriever.js` (BM25, em JS puro) | 4d |
| A prova de que nada vira diagnóstico | `tests/rag.test.mjs` | 4e |

## 6. Como a busca escolhe o cartão (BM25, explicado com balas)

Pense em cada cartão como um saquinho de palavras.

- **Quanto mais vezes** uma palavra da sua ficha aparece no cartão, mais pontos ele ganha.
  Exemplo: "cabeça" aparece 3 vezes, então são 3 balas.
- **Palavra rara vale mais.** "Enxaqueca" aparece em poucos cartões, então vale mais que "dor", que aparece em todos.
- **Cartão gigante não pode ganhar só por ser grande.** O BM25 dá um desconto para textos compridos.

No fim, os 3 cartões com mais pontos vão para a resposta. Isso cabe em umas 40 linhas de JS e não precisa de
internet nem de modelo de IA.

---

## 7. Etapa 4a feita: a ficha (o "caderninho" do Zelo)

Antes de procurar na estante, o Zelo precisa saber **o que procurar**. Para isso ele faz perguntas com botões
e anota as respostas num caderninho. Esse caderninho se chama `intake` (ficha, em inglês).

### O caminho da conversa agora

```text
rosto → "Oi!" → scan → "Como está seu corpo?"
                          ├─ Bem ───────────────► "Que bom" (fim)
                          ├─ Com cansaço ──► desde quando? → água? → comida? → conselho de cansaço
                          ├─ Com dor ──────► onde? → desde quando? → água? → comida? → escala 1–10
                          └─ Com mal-estar ► onde? → desde quando? → água? → comida? → conselho
```

### Onde está no código

1. **As perguntas** ficam numa lista em `renderer/js/dialog.js`, dentro de `TEXT.intake`. Cada pergunta tem:
   - `key`: o nome da anotação no caderninho (`onde`, `desde`, `agua`, `comida`);
   - `for`: para quais respostas do corpo ela aparece. "Onde dói?" não faz sentido para quem só está cansado;
   - `options`: os botões.

   ```js
   { key: 'agua', for: ['dor', 'malestar', 'cansaco'], q: 'Você bebeu água hoje?', options: [...] }
   ```

   Para **adicionar uma pergunta**, basta colocar mais um item nessa lista. Nenhum outro código muda.

2. **Escolher quais perguntas fazer**: quando a pessoa responde o corpo, o Zelo filtra a lista:

   ```js
   intakeQs = TEXT.intake.filter((q) => q.for.includes(id));
   ```

   É como separar só as fichas da cor certa.

3. **Anotar a resposta**: cada clique vira uma linha no caderninho: `answers[q.key] = id`.
   Um botão que não existe é recusado (`return false`), então ninguém consegue "inventar" uma resposta.

4. **Ler o caderninho**: `dialog.intake` devolve uma cópia, por exemplo:

   ```js
   { body: 'dor', onde: 'cabeca', desde: 'hoje', agua: 'pouca', comida: 'sim' }
   ```

   É isso que o **alarme** (4b) e a **busca** (4d) vão ler.

5. **Apagar no fim**: na função `finish()` o caderninho é zerado (`answers = {}`). O Zelo não guarda nada.

### Como foi testado

- **Testes primeiro**: escrevi os testes antes do código, e eles falharam (vermelho). Depois veio o código, e
  passaram (verde). Hoje são 16 testes: `npm test`.
- **Janela real**: com o rosto na câmera, as fichas de dor (até a escala) e de cansaço (até o conselho)
  funcionaram. O foco do teclado vai sozinho para o primeiro botão de cada pergunta.

---

*Próximas seções: serão escritas conforme cada parte (4b → 4e) for implementada.*
