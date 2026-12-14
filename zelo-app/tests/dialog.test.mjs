import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { painBand, createDialog, S, TEXT, TIMING, expressionSignal, scanVerdict, hasRisk, buildSummary } from '../renderer/js/dialog.js';

test('faixas da escala 1–10', () => {
  for (const n of [1, 2, 3]) assert.equal(painBand(n), 'leve');
  for (const n of [4, 5, 6]) assert.equal(painBand(n), 'moderado');
  for (const n of [7, 8, 9, 10]) assert.equal(painBand(n), 'alto');
  for (const n of [0, 11, 2.5, NaN, '5']) assert.equal(painBand(n), null);
});

test('textos de faixa alta sempre recomendam profissional de saúde', () => {
  for (const t of Object.values(TEXT.advice)) assert.match(t, /profissional de saúde/);
  assert.match(TEXT.advice.alto, /^Dor alta\. Procure um profissional de saúde/);
});

function setup() {
  mock.timers.enable({ apis: ['setTimeout'] });
  const said = [];
  const ui = {
    say: (text, mood) => said.push({ text, mood }),
    showPain() {}, showRestart() {}, scan() {}, onState() {}, showChoices() {}, showText() {}, showSummary() {},
  };
  const d = createDialog(ui);
  d.start();
  d.cameraChanged(true);
  return { d, said };
}

// Ficha para quem está com dor: corpo → onde → desde quando → água → comida → escala.
const FICHA_DOR = ['dor', 'cabeca', 'hoje', 'sim', 'sim'];
function fillFicha(d, ids = FICHA_DOR) { for (const id of ids) assert.equal(d.choose(id), true, id); }

test('fluxo completo e as 3 faixas', () => {
  for (const [n, band, mood] of [[2, 'leve', 'happy'], [5, 'moderado', 'curious'], [9, 'alto', 'worried']]) {
    const { d, said } = setup();
    d.faceFound();
    mock.timers.tick(TIMING.faceHold - 1);
    assert.equal(d.state, S.IDLE, 'espera ~1 s de rosto');
    mock.timers.tick(1);
    assert.equal(d.state, S.GREETING);
    mock.timers.tick(TIMING.greeting);
    assert.equal(d.state, S.SCANNING);
    mock.timers.tick(TIMING.scan);
    assert.equal(d.state, S.BODY, 'todo mundo passa pela ficha');
    fillFicha(d);
    assert.equal(d.state, S.ASK_PAIN);
    assert.equal(d.answer(11), false);
    assert.equal(d.answer(n), true);
    assert.equal(d.state, S.ANSWERED);
    mock.timers.tick(TIMING.answered);
    assert.equal(d.state, S.ADVICE);
    assert.deepEqual(said.at(-1), { text: TEXT.advice[band], mood });
    mock.timers.tick(TIMING.advice);
    assert.equal(d.state, S.IDLE);
    mock.timers.reset();
  }
});

test('sem rosto >3 s pausa e retoma; <3 s não pausa', () => {
  const { d } = setup();
  d.faceFound();
  for (const ms of [TIMING.faceHold, TIMING.greeting, TIMING.scan]) mock.timers.tick(ms);
  fillFicha(d);
  assert.equal(d.state, S.ASK_PAIN);
  d.faceLost();
  mock.timers.tick(2000);
  d.faceFound();
  mock.timers.tick(5000);
  assert.equal(d.state, S.ASK_PAIN, 'piscada curta não pausa');
  d.faceLost();
  mock.timers.tick(TIMING.lostPause);
  assert.equal(d.state, S.PAUSED);
  d.faceFound();
  assert.equal(d.state, S.ASK_PAIN, 'retoma onde parou');
  mock.timers.reset();
});

// ---------- Check-in emocional ----------

const neutral = { smile: 0.3, browFrown: 0, mouthOpen: 0, eyesClosed: 0.1, mouthDown: 0, browInnerUp: 0 };

test('sinais de expressão e veredito do scan', () => {
  assert.equal(expressionSignal(neutral), null);
  assert.equal(expressionSignal({ ...neutral, eyesClosed: 0.6 }), 'tired');
  assert.equal(expressionSignal({ ...neutral, mouthOpen: 0.7 }), 'tired');
  assert.equal(expressionSignal({ ...neutral, smile: 0.05, mouthDown: 0.4 }), 'down');
  assert.equal(expressionSignal({ ...neutral, smile: 0.5, mouthDown: 0.4 }), null, 'sorrindo não conta');
  assert.equal(scanVerdict({ total: 5, tired: 5, down: 0 }), null, 'poucos frames');
  assert.equal(scanVerdict({ total: 20, tired: 13, down: 0 }), 'tired');
  assert.equal(scanVerdict({ total: 20, tired: 4, down: 14 }), 'down');
  assert.equal(scanVerdict({ total: 20, tired: 8, down: 3 }), null);
});

test('palavras de risco', () => {
  for (const t of ['Às vezes penso em SUICÍDIO', 'não aguento mais', 'quero me matar', 'Quero sumir']) assert.ok(hasRisk(t), t);
  for (const t of ['', 'estou cansado do trabalho', 'dormi mal']) assert.ok(!hasRisk(t), t);
});

test('resumo repete respostas, sem rótulo, sempre com CVV', () => {
  const low = buildSummary({ humor: 'bem', sono: 'bem', energia: 'normal', apoio: 'sim' });
  assert.equal(low.concern, 'low');
  assert.match(low.said, /tem se sentido bem.* e tem com quem conversar\.$/);
  const high = buildSummary({ humor: 'mal', sono: 'bem', energia: 'normal', apoio: 'sim' });
  assert.equal(high.concern, 'high');
  const med = buildSummary({ humor: 'baixo', sono: 'pouco', energia: 'normal', apoio: 'sim' });
  assert.equal(med.concern, 'medium');
  for (const s of [low, med, high]) {
    assert.ok(s.tips.at(-1).includes('188'));
    assert.doesNotMatch(s.said + s.tips.join(' '), /depress|ansiedade|transtorno|diagn/i);
  }
});

function ui2() {
  const log = { said: [], choices: null, summary: null, text: false };
  return {
    log,
    say: (text) => log.said.push(text), showPain() {}, showRestart() {}, scan() {}, onState() {},
    showChoices: (c) => (log.choices = c), showText: (on) => (log.text = on), showSummary: (s) => (log.summary = s),
  };
}
function toScanEnd(d, frames) {
  d.faceFound();
  mock.timers.tick(TIMING.faceHold);
  mock.timers.tick(TIMING.greeting);
  for (const f of frames) d.expression(f);
  mock.timers.tick(TIMING.scan);
}

test('expressão neutra: vai direto para a ficha (corpo)', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const u = ui2(); const d = createDialog(u); d.start(); d.cameraChanged(true);
  toScanEnd(d, Array(20).fill(neutral));
  assert.equal(d.state, S.BODY);
  assert.equal(u.log.said.at(-1), TEXT.bodyFirst);
  mock.timers.reset();
});

test('check-in completo → corpo → dor; convite só 1 vez', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const u = ui2(); const d = createDialog(u); d.start(); d.cameraChanged(true);
  const tired = { ...neutral, eyesClosed: 0.7 };
  toScanEnd(d, Array(20).fill(tired));
  assert.equal(d.state, S.OFFER_CHECKIN);
  assert.equal(u.log.said.at(-1), TEXT.offer.tired);
  d.choose('yes');
  for (const [q, a] of [['humor', 'baixo'], ['sono', 'pouco'], ['energia', 'baixa'], ['apoio', 'asvezes']]) {
    assert.equal(d.state, S.CHECKIN, q);
    assert.equal(d.choose('xyz'), false);
    d.choose(a);
  }
  assert.equal(d.state, S.CHECKIN_TEXT);
  d.faceLost(); mock.timers.tick(TIMING.lostPause + 10);
  assert.equal(d.state, S.CHECKIN_TEXT, 'escrevendo não pausa');
  d.faceFound();
  d.submitText('ando cansado');
  assert.equal(d.state, S.SUMMARY);
  assert.equal(u.log.summary.concern, 'high');
  d.choose('continue');
  assert.equal(d.state, S.BODY);
  d.choose('dor');
  assert.equal(d.state, S.INTAKE);
  fillFicha(d, FICHA_DOR.slice(1));
  assert.equal(d.state, S.ASK_PAIN);
  d.answer(8); mock.timers.tick(TIMING.answered); mock.timers.tick(TIMING.advice);
  assert.equal(d.state, S.IDLE);
  d.restart(); mock.timers.tick(TIMING.greeting);
  for (const f of Array(20).fill(tired)) d.expression(f);
  mock.timers.tick(TIMING.scan);
  assert.equal(d.state, S.BODY, 'não convida de novo na mesma sessão');
  mock.timers.reset();
});

test('texto com risco vai para CRISIS; "agora não" pula o check-in', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  let u = ui2(); let d = createDialog(u); d.start(); d.cameraChanged(true);
  d.debugForceCheckin(); toScanEnd(d, []);
  d.choose('yes');
  for (const a of ['mal', 'mal', 'muito', 'nao']) d.choose(a);
  d.submitText('não aguento mais');
  assert.equal(d.state, S.CRISIS);
  assert.ok(u.log.summary.tips.some((t) => t.includes('188')));
  assert.ok(u.log.summary.tips.some((t) => t.includes('192')));
  d.choose('back');
  assert.equal(d.state, S.IDLE);

  u = ui2(); d = createDialog(u); d.start(); d.cameraChanged(true);
  d.debugForceCheckin(); toScanEnd(d, []);
  d.choose('no');
  assert.equal(d.state, S.BODY);
  mock.timers.reset();
});

test('corpo "bem" encerra com mensagem e volta ao início', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const u = ui2(); const d = createDialog(u); d.start(); d.cameraChanged(true);
  d.debugForceCheckin(); toScanEnd(d, []);
  d.choose('yes');
  for (const a of ['bem', 'bem', 'normal', 'sim']) d.choose(a);
  d.submitText('');
  d.choose('continue');
  d.choose('bem');
  assert.equal(d.state, S.CLOSING);
  assert.equal(u.log.said.at(-1), TEXT.closing.bem);
  mock.timers.tick(TIMING.advice);
  assert.equal(d.state, S.IDLE);
  mock.timers.reset();
});

test('depois do convite ao check-in, a ficha não comenta sorriso', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const u = ui2(); const d = createDialog(u); d.start(); d.cameraChanged(true);
  d.debugForceCheckin();
  toScanEnd(d, Array(20).fill({ ...neutral, smile: 0.8 }));
  assert.equal(d.state, S.OFFER_CHECKIN);
  d.choose('no');
  assert.equal(d.state, S.BODY);
  assert.equal(u.log.said.at(-1), TEXT.bodyFirst);
  mock.timers.reset();
});

// ---------- Ficha inicial (Etapa 4a) ----------

test('ficha com dor pergunta onde, desde quando, água e comida; depois a escala', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const u = ui2(); const d = createDialog(u); d.start(); d.cameraChanged(true);
  toScanEnd(d, Array(20).fill(neutral));
  d.choose('dor');
  const keys = [];
  for (const id of FICHA_DOR.slice(1)) {
    assert.equal(d.state, S.INTAKE);
    assert.equal(d.choose('xyz'), false, 'opção que não existe é recusada');
    keys.push(d.intakeKey);
    d.choose(id);
  }
  assert.deepEqual(keys, ['onde', 'desde', 'agua', 'comida']);
  assert.deepEqual(d.intake, { body: 'dor', onde: 'cabeca', desde: 'hoje', agua: 'sim', comida: 'sim' });
  assert.equal(d.state, S.ASK_PAIN);
  mock.timers.reset();
});

test('ficha com cansaço não pergunta "onde" e termina no conselho de cansaço; a ficha some no fim', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const u = ui2(); const d = createDialog(u); d.start(); d.cameraChanged(true);
  toScanEnd(d, Array(20).fill(neutral));
  d.choose('cansaco');
  const keys = [];
  for (const id of ['dias', 'pouca', 'pouco']) { keys.push(d.intakeKey); d.choose(id); }
  assert.deepEqual(keys, ['desde', 'agua', 'comida']);
  assert.equal(d.state, S.CLOSING);
  assert.equal(u.log.said.at(-1), TEXT.closing.cansaco);
  assert.equal(d.intake.desde, 'dias');
  mock.timers.tick(TIMING.advice);
  assert.equal(d.state, S.IDLE);
  assert.deepEqual(d.intake, {}, 'nada fica guardado depois da conversa');
  mock.timers.reset();
});

test('corpo "bem" pula a ficha; sorriso no scan aparece na pergunta do corpo', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const u = ui2(); const d = createDialog(u); d.start(); d.cameraChanged(true);
  toScanEnd(d, Array(20).fill({ ...neutral, smile: 0.8 }));
  assert.equal(u.log.said.at(-1), TEXT.smile + TEXT.bodyFirst);
  d.choose('bem');
  assert.equal(d.state, S.CLOSING);
  mock.timers.reset();
});
