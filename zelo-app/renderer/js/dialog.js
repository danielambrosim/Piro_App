// Máquina de estados da conversa. Sem DOM: a interface entra por `ui` (dá para testar no Node).
// IDLE → (rosto ~1 s) GREETING → SCANNING → BODY (ficha) → INTAKE (perguntas) → ASK_PAIN → ANSWERED → ADVICE → IDLE
//   BODY "bem" → CLOSING; ficha sem dor → CLOSING.
// Se o scan sugerir pouca energia ou desânimo (1 vez por sessão de câmera), antes da ficha:
//   SCANNING → OFFER_CHECKIN → CHECKIN (4 perguntas) → CHECKIN_TEXT → SUMMARY → BODY
// Texto com sinal de risco → CRISIS (mostra CVV 188 / SAMU 192).
// Sem rosto por mais de 3 s → PAUSED (menos enquanto a pessoa escreve ou lê); rosto volta → retoma.
// Nada aqui é diagnóstico: a expressão só decide se o Zelo PERGUNTA; o resumo repete o que a pessoa marcou.

export const TEXT = {
  camOff: 'Ligue a câmera para conversar comigo.',
  idle: 'Fique de frente para a câmera que eu começo.',
  idleAgain: 'Quando quiser conversar de novo, clique no botão abaixo.',
  greeting: 'Oi! Eu sou o Zelo. Que bom te ver.',
  scanning: 'Só um instante, estou te enquadrando.',
  smile: 'Que bom ver esse sorriso. ',
  askPain: 'De 1 a 10, quanto dói agora? Se não sentir dor, toque em 1.',
  answered: (n) => `Você marcou ${n}.`,
  advice: {
    leve: 'Dor leve. Descanse, beba água e observe como ela muda. Se piorar ou não passar, procure um profissional de saúde.',
    moderado: 'Dor moderada. Pare o que estiver fazendo e descanse. Se continuar ou piorar, procure um profissional de saúde.',
    alto: 'Dor alta. Procure um profissional de saúde. Se a dor for muito forte ou começou de repente, ligue 192 (SAMU).',
  },
  paused: 'Não estou te vendo. Volte para a frente da câmera.',

  offer: {
    tired: 'Pode ser impressão minha, mas você parece com pouca energia hoje. Quer conversar um pouco sobre como está se sentindo?',
    down: 'Pode ser impressão minha, mas você parece um pouco pra baixo hoje. Quer conversar um pouco sobre como está se sentindo?',
  },
  offerYes: 'Quero conversar',
  offerNo: 'Agora não',
  checkin: [
    {
      key: 'humor',
      q: 'Como você tem se sentido nos últimos dias?',
      options: [
        { id: 'bem', label: 'Bem', said: 'tem se sentido bem', weight: 0 },
        { id: 'medio', label: 'Mais ou menos', said: 'tem se sentido mais ou menos', weight: 1 },
        { id: 'baixo', label: 'Pra baixo', said: 'tem se sentido pra baixo', weight: 1,
          tip: 'Faça uma coisa pequena de que você gosta hoje, mesmo que por 10 minutos.' },
        { id: 'mal', label: 'Muito mal', said: 'tem se sentido muito mal', weight: 3 },
      ],
    },
    {
      key: 'sono',
      q: 'E o sono, como anda?',
      options: [
        { id: 'bem', label: 'Durmo bem', said: 'está dormindo bem', weight: 0 },
        { id: 'pouco', label: 'Durmo pouco', said: 'está dormindo pouco', weight: 1,
          tip: 'Tente deitar e acordar no mesmo horário e deixar o celular de lado antes de dormir.' },
        { id: 'mal', label: 'Durmo mal', said: 'está dormindo mal', weight: 1,
          tip: 'Tente deitar e acordar no mesmo horário e deixar o celular de lado antes de dormir.' },
        { id: 'demais', label: 'Durmo demais', said: 'está dormindo mais que o normal', weight: 1 },
      ],
    },
    {
      key: 'energia',
      q: 'Como está sua energia para as coisas do dia a dia?',
      options: [
        { id: 'normal', label: 'Normal', said: 'está com a energia normal', weight: 0 },
        { id: 'baixa', label: 'Um pouco baixa', said: 'está com a energia um pouco baixa', weight: 1,
          tip: 'Pausas curtas, água e um pouco de luz do dia costumam ajudar.' },
        { id: 'muito', label: 'Muito baixa', said: 'está com a energia muito baixa', weight: 2,
          tip: 'Pausas curtas, água e um pouco de luz do dia costumam ajudar.' },
      ],
    },
    {
      key: 'apoio',
      q: 'Você tem alguém com quem conversar quando precisa?',
      options: [
        { id: 'sim', label: 'Tenho', said: 'tem com quem conversar', weight: 0 },
        { id: 'asvezes', label: 'Às vezes', said: 'às vezes tem com quem conversar', weight: 1,
          tip: 'Mandar uma mensagem para alguém de confiança hoje já é um bom começo.' },
        { id: 'nao', label: 'Não tenho', said: 'não tem com quem conversar agora', weight: 1,
          tip: 'Mandar uma mensagem para alguém de confiança hoje já é um bom começo.' },
      ],
    },
  ],
  writeAsk: 'Se quiser, conte com suas palavras o que está acontecendo. É opcional, e o texto não sai deste computador.',
  summarySay: {
    low: 'Obrigado por compartilhar. Separei algumas sugestões para você.',
    medium: 'Obrigado por me contar. Os últimos dias não parecem fáceis. Separei algumas sugestões.',
    high: 'Obrigado por confiar em mim. O que você contou merece atenção, e conversar com um profissional pode ajudar bastante.',
  },
  summaryPro: {
    low: 'Se algo mudar ou piorar, procure um profissional de saúde.',
    medium: 'Se isso dura mais de duas semanas ou atrapalha seu dia a dia, procure um psicólogo ou a UBS mais próxima.',
    high: 'Procure um psicólogo, um médico ou a UBS mais próxima assim que puder.',
  },
  cvv: 'Precisa conversar agora? O CVV atende 24 horas, de graça, pelo telefone 188.',
  continue: 'Continuar',
  body: 'Se estiver tudo bem pra você, queria saber também do seu corpo. Como ele está agora?',
  bodyFirst: 'Me conta: como está o seu corpo agora?',
  bodyOptions: [
    { id: 'bem', label: 'Bem' },
    { id: 'cansaco', label: 'Com cansaço' },
    { id: 'dor', label: 'Com alguma dor' },
    { id: 'malestar', label: 'Com mal-estar' },
  ],
  // Ficha inicial (Etapa 4a). `for` diz para quais respostas do corpo a pergunta aparece.
  // As respostas formam o objeto `intake`, que fica só na memória e some no fim da conversa.
  intake: [
    { key: 'onde', for: ['dor', 'malestar'], q: 'Onde incomoda mais?', options: [
      { id: 'cabeca', label: 'Cabeça' }, { id: 'peito', label: 'Peito' }, { id: 'barriga', label: 'Barriga' },
      { id: 'costas', label: 'Costas' }, { id: 'membros', label: 'Braços ou pernas' }, { id: 'geral', label: 'No corpo todo' },
    ] },
    { key: 'desde', for: ['dor', 'malestar', 'cansaco'], q: 'Desde quando você está assim?', options: [
      { id: 'hoje', label: 'Desde hoje' }, { id: 'dias', label: 'Há alguns dias' }, { id: 'semanas', label: 'Há semanas ou mais' },
    ] },
    { key: 'agua', for: ['dor', 'malestar', 'cansaco'], q: 'Você bebeu água hoje?', options: [
      { id: 'sim', label: 'Bebi bastante' }, { id: 'pouca', label: 'Bebi pouca' }, { id: 'nao', label: 'Quase nada' },
    ] },
    { key: 'comida', for: ['dor', 'malestar', 'cansaco'], q: 'E comeu alguma coisa hoje?', options: [
      { id: 'sim', label: 'Comi bem' }, { id: 'pouco', label: 'Comi pouco' }, { id: 'nao', label: 'Ainda não' },
    ] },
  ],
  closing: {
    bem: 'Que bom. Cuide-se, e pode voltar quando quiser.',
    cansaco: 'Seu corpo pode estar pedindo descanso. Beba água, coma algo leve e, se puder, durma mais cedo hoje. Se o cansaço durar vários dias, procure um profissional de saúde.',
    malestar: 'Descanse e observe como você se sente. Se o mal-estar piorar, procure um profissional de saúde. Em emergência, ligue 192 (SAMU).',
  },
  crisisSay: 'Obrigado por me contar. O que você escreveu é sério, e você não precisa enfrentar isso sem ajuda.',
  crisisLines: [
    'Ligue agora para o CVV: 188. Atende 24 horas, de graça.',
    'Se você corre perigo agora, ligue 192 (SAMU) ou vá a um pronto-socorro.',
    'Se puder, chame alguém de confiança para ficar com você.',
  ],
  backToStart: 'Voltar ao início',
};

export const S = {
  IDLE: 'IDLE', GREETING: 'GREETING', SCANNING: 'SCANNING', ASK_PAIN: 'ASK_PAIN',
  ANSWERED: 'ANSWERED', ADVICE: 'ADVICE', PAUSED: 'PAUSED',
  OFFER_CHECKIN: 'OFFER_CHECKIN', CHECKIN: 'CHECKIN', CHECKIN_TEXT: 'CHECKIN_TEXT', SUMMARY: 'SUMMARY',
  BODY: 'BODY', INTAKE: 'INTAKE', CLOSING: 'CLOSING', CRISIS: 'CRISIS',
};

export const TIMING = {
  faceHold: 1000, greeting: 3000, scan: 2500, answered: 1800, advice: 14000, lostPause: 3000, pausedGiveUp: 20000,
};

// Estados em que a pessoa pode estar olhando para o teclado ou lendo: sumir da câmera não pausa.
const NO_PAUSE = new Set([S.IDLE, S.PAUSED, S.CHECKIN_TEXT, S.SUMMARY, S.CRISIS]);

// 1–3 leve, 4–6 moderado, 7–10 alto. Fora disso: null.
export function painBand(n) {
  if (!Number.isInteger(n) || n < 1 || n > 10) return null;
  return n <= 3 ? 'leve' : n <= 6 ? 'moderado' : 'alto';
}

const BAND_MOOD = { leve: 'happy', moderado: 'curious', alto: 'worried' };

// Um frame da expressão suavizada sugere pouca energia ('tired'), desânimo ('down') ou nada (null).
// shortcut: limiares escolhidos à mão; calibrar com o painel Ctrl+D em pessoas reais antes de qualquer uso sério.
export function expressionSignal(e) {
  if (e.eyesClosed > 0.45 || e.mouthOpen > 0.6) return 'tired'; // pálpebras caídas ou bocejo
  if (e.smile < 0.15 && (e.mouthDown > 0.25 || e.browInnerUp > 0.35)) return 'down';
  return null;
}

// Só oferece o check-in se a maior parte do scan mostrou o mesmo sinal.
export function scanVerdict(counts) {
  const total = counts.total || 0;
  if (total < 10) return null;
  const best = (counts.tired || 0) >= (counts.down || 0) ? 'tired' : 'down';
  return (counts[best] || 0) / total >= 0.6 ? best : null;
}

// Palavras que indicam risco. Na dúvida, mostra apoio (falso positivo é aceitável aqui).
const RISK = [
  'suicid', 'me matar', 'se matar', 'quero morrer', 'vontade de morrer', 'nao quero viver', 'tirar minha vida',
  'acabar com tudo', 'acabar com a minha vida', 'me machucar', 'me cortar', 'nao aguento mais', 'quero sumir', 'sem saida',
];
export function hasRisk(text) {
  const t = String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return RISK.some((w) => t.includes(w));
}

// Resumo do que a pessoa marcou + sugestões. Sem nota, sem rótulo.
export function buildSummary(answers) {
  const chosen = TEXT.checkin
    .map((q) => q.options.find((o) => o.id === answers[q.key]))
    .filter(Boolean);
  const score = chosen.reduce((sum, o) => sum + o.weight, 0);
  const concern = chosen.some((o) => o.weight >= 3) || score >= 4 ? 'high' : score >= 2 ? 'medium' : 'low';
  const said = chosen.length ? 'Você contou que ' + joinPt(chosen.map((o) => o.said)) + '.' : '';
  const tips = [...new Set(chosen.map((o) => o.tip).filter(Boolean))];
  return { concern, said, tips: [TEXT.summaryPro[concern], ...tips, TEXT.cvv] };
}
const joinPt = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' e ' + list.at(-1));

/**
 * ui: { say(text, mood), showPain(bool), showRestart(bool), scan(bool), onState(state, pain),
 *       showChoices([{id,label}] | null), showText(bool), showSummary({said, tips} | {lines} | null) }
 */
export function createDialog(ui) {
  let state = null;
  let pain = null;
  let present = false;
  let cameraOn = false;
  let needFresh = false; // depois de uma conversa, espera o rosto sair (ou o botão) antes de recomeçar
  let resumeTo = null;
  let smileMax = 0;
  let counts = { total: 0, tired: 0, down: 0 };
  let offered = false; // o convite ao check-in aparece no máximo 1 vez por sessão de câmera
  let forceOffer = false; // debug
  let offerKind = 'tired';
  let qIndex = 0;
  let answers = {};
  let intakeQs = []; // perguntas da ficha que valem para a resposta do corpo
  let iIndex = 0;
  let stepTimer = null;
  let faceTimer = null;

  const after = (ms, fn) => { clearTimeout(stepTimer); stepTimer = setTimeout(fn, ms); };
  const pausable = () => !NO_PAUSE.has(state);
  const finish = () => { needFresh = true; answers = {}; enter(S.IDLE); }; // a ficha some aqui

  function enter(next) {
    clearTimeout(stepTimer);
    state = next;
    ui.scan(next === S.SCANNING);
    ui.showPain(next === S.ASK_PAIN);
    ui.showText(next === S.CHECKIN_TEXT);
    ui.showChoices(null);
    if (next !== S.SUMMARY && next !== S.CRISIS) ui.showSummary(null);
    ui.showRestart(next === S.ADVICE || next === S.CLOSING || (next === S.IDLE && needFresh && cameraOn));

    switch (next) {
      case S.IDLE:
        pain = null;
        ui.say(!cameraOn ? TEXT.camOff : needFresh ? TEXT.idleAgain : TEXT.idle, 'idle');
        if (present) armGreeting();
        break;
      case S.GREETING:
        pain = null;
        answers = {};
        ui.say(TEXT.greeting, 'happy');
        after(TIMING.greeting, () => enter(S.SCANNING));
        break;
      case S.SCANNING:
        smileMax = 0;
        counts = { total: 0, tired: 0, down: 0 };
        ui.say(TEXT.scanning, 'scan');
        after(TIMING.scan, () => {
          const verdict = forceOffer ? 'tired' : offered ? null : scanVerdict(counts);
          forceOffer = false;
          if (verdict) { offered = true; offerKind = verdict; enter(S.OFFER_CHECKIN); }
          else enter(S.BODY);
        });
        break;
      case S.OFFER_CHECKIN:
        smileMax = 0; // depois do convite, "que bom ver esse sorriso" soaria fora de contexto
        ui.say(TEXT.offer[offerKind], 'curious');
        ui.showChoices([{ id: 'yes', label: TEXT.offerYes }, { id: 'no', label: TEXT.offerNo }]);
        break;
      case S.CHECKIN: {
        const q = TEXT.checkin[qIndex];
        ui.say(q.q, 'curious');
        ui.showChoices(q.options.map(({ id, label }) => ({ id, label })));
        break;
      }
      case S.CHECKIN_TEXT:
        ui.say(TEXT.writeAsk, 'curious');
        break;
      case S.SUMMARY: {
        const sum = buildSummary(answers);
        ui.say(TEXT.summarySay[sum.concern], sum.concern === 'low' ? 'happy' : 'worried');
        ui.showSummary(sum);
        ui.showChoices([{ id: 'continue', label: TEXT.continue }]);
        break;
      }
      case S.BODY: {
        // Depois do check-in, "também"; direto do scan, pergunta simples (com o sorriso, se houve).
        const fromCheckin = 'humor' in answers;
        ui.say(fromCheckin ? TEXT.body : (smileMax > 0.45 ? TEXT.smile : '') + TEXT.bodyFirst, 'curious');
        smileMax = 0;
        ui.showChoices(TEXT.bodyOptions);
        break;
      }
      case S.INTAKE: {
        const q = intakeQs[iIndex];
        ui.say(q.q, 'curious');
        ui.showChoices(q.options);
        break;
      }
      case S.CLOSING:
        ui.say(TEXT.closing[answers.body], answers.body === 'bem' ? 'happy' : 'curious');
        after(TIMING.advice, finish);
        break;
      case S.CRISIS:
        ui.say(TEXT.crisisSay, 'worried');
        ui.showSummary({ said: '', tips: TEXT.crisisLines });
        ui.showChoices([{ id: 'back', label: TEXT.backToStart }]);
        break;
      case S.ASK_PAIN:
        ui.say((smileMax > 0.45 ? TEXT.smile : '') + TEXT.askPain, 'curious');
        break;
      case S.ANSWERED:
        ui.say(TEXT.answered(pain), BAND_MOOD[painBand(pain)]);
        after(TIMING.answered, () => enter(S.ADVICE));
        break;
      case S.ADVICE: {
        const band = painBand(pain);
        ui.say(TEXT.advice[band], BAND_MOOD[band]);
        after(TIMING.advice, finish);
        break;
      }
      case S.PAUSED:
        ui.say(TEXT.paused, 'worried');
        after(TIMING.pausedGiveUp, () => enter(S.IDLE));
        break;
    }
    ui.onState(state, pain);
  }

  function armGreeting() {
    clearTimeout(faceTimer);
    if (needFresh || !cameraOn) return;
    faceTimer = setTimeout(() => {
      if (state === S.IDLE && present) enter(S.GREETING);
    }, TIMING.faceHold);
  }

  return {
    get state() { return state; },
    get pain() { return pain; },
    // A ficha atual (cópia). É o que o alarme (4b) e a busca (4d) vão ler.
    get intake() {
      const keys = ['body', ...TEXT.intake.map((q) => q.key)];
      return Object.fromEntries(keys.filter((k) => k in answers).map((k) => [k, answers[k]]));
    },
    get intakeKey() { return state === S.INTAKE ? intakeQs[iIndex].key : null; },
    start() { enter(S.IDLE); },

    cameraChanged(on) {
      cameraOn = on;
      present = false;
      needFresh = false;
      offered = false;
      clearTimeout(faceTimer);
      enter(S.IDLE);
    },

    faceFound() {
      present = true;
      clearTimeout(faceTimer);
      if (state === S.IDLE) armGreeting();
      else if (state === S.PAUSED) enter(resumeTo);
    },

    faceLost() {
      present = false;
      clearTimeout(faceTimer);
      if (state === S.IDLE && needFresh) { needFresh = false; enter(S.IDLE); return; }
      if (!pausable()) return;
      faceTimer = setTimeout(() => {
        if (present || !pausable()) return;
        resumeTo = state;
        enter(S.PAUSED);
      }, TIMING.lostPause);
    },

    expression(e) {
      if (state !== S.SCANNING) return;
      smileMax = Math.max(smileMax, e.smile);
      counts.total++;
      const sig = expressionSignal(e);
      if (sig) counts[sig]++;
    },

    choose(id) {
      if (state === S.OFFER_CHECKIN) {
        if (id === 'yes') { qIndex = 0; enter(S.CHECKIN); } else enter(S.BODY);
      } else if (state === S.CHECKIN) {
        const q = TEXT.checkin[qIndex];
        if (!q.options.some((o) => o.id === id)) return false;
        answers[q.key] = id;
        qIndex++;
        enter(qIndex < TEXT.checkin.length ? S.CHECKIN : S.CHECKIN_TEXT);
      } else if (state === S.SUMMARY && id === 'continue') {
        enter(S.BODY);
      } else if (state === S.BODY) {
        if (!TEXT.bodyOptions.some((o) => o.id === id)) return false;
        answers.body = id;
        intakeQs = TEXT.intake.filter((q) => q.for.includes(id));
        iIndex = 0;
        enter(intakeQs.length ? S.INTAKE : S.CLOSING);
      } else if (state === S.INTAKE) {
        const q = intakeQs[iIndex];
        if (!q.options.some((o) => o.id === id)) return false;
        answers[q.key] = id;
        iIndex++;
        if (iIndex < intakeQs.length) enter(S.INTAKE);
        else enter(answers.body === 'dor' ? S.ASK_PAIN : S.CLOSING);
      } else if (state === S.CRISIS && id === 'back') {
        finish();
      } else return false;
      return true;
    },

    // O texto só é verificado aqui e descartado: não é guardado, registrado nem enviado.
    submitText(text) {
      if (state !== S.CHECKIN_TEXT) return false;
      enter(hasRisk(text) ? S.CRISIS : S.SUMMARY);
      return true;
    },

    answer(n) {
      if (state !== S.ASK_PAIN || painBand(n) === null) return false;
      pain = n;
      enter(S.ANSWERED);
      return true;
    },

    restart() {
      needFresh = false;
      if (present && cameraOn) enter(S.GREETING);
      else enter(S.IDLE);
    },

    debugForceCheckin() { forceOffer = true; },
  };
}
