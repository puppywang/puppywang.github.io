/* Btuu Bunny: Number Hop — a math platformer for kids (ages 5–8).
 * Original game by Btuu Studio. Pure Canvas 2D, no external assets.
 */
(() => {
'use strict';

// ====================== constants ======================
const VERSION = '1.2.0';
const T = 48, VW = 1024, VH = 576, ROWS = 12, GY = 10;
const GLIDE_V = 1.6, GLIDE_T = 36; // ear glide: capped fall speed, frames per jump
const RAINBOW = ['#ef5350', '#ffa726', '#ffee58', '#66bb6a', '#42a5f5', '#ab47bc'];
const FONT = '"Nunito","Trebuchet MS","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const wrap = document.getElementById('wrap');
const overlay = document.getElementById('overlay');
const hud = document.getElementById('hud-buttons');
const touchUI = document.getElementById('touch');

// ====================== storage ======================
const LS_SET = 'btuu.hop.settings.v1', LS_PROG = 'btuu.hop.progress.v1';
const defaultSettings = () => ({
  lang: /^zh/i.test(navigator.language || '') ? 'zh' : 'en',
  voice: true, sound: true, music: true, maxNum: 100,
  topics: { add: true, sub: true, pattern: true, shape: true },
  sessionMin: 20, unlockAll: false,
});
const defaultProgress = () => ({ unlocked: 1, stars: [0, 0, 0, 0, 0], diff: 1, streak: 0, miss: 0, stats: {}, clovers: [0, 0, 0, 0, 0] });
function loadJSON(k, def) {
  try { const v = JSON.parse(localStorage.getItem(k)); return v ? Object.assign(def(), v) : def(); }
  catch (e) { return def(); }
}
function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
let settings = loadJSON(LS_SET, defaultSettings);
settings.topics = Object.assign(defaultSettings().topics, settings.topics);
let progress = loadJSON(LS_PROG, defaultProgress);
const saveSettings = () => saveJSON(LS_SET, settings);
const saveProgress = () => saveJSON(LS_PROG, progress);

// ====================== i18n ======================
const STR = {
  zh: {
    title: '布兔数学跳跳乐', subtitle: '跑一跑、跳一跳、算一算，帮小兔布布回到胡萝卜小屋！',
    play: '开始冒险', levels: '选择关卡', parents: '家长设置', back: '返回', resume: '继续游戏',
    map: '关卡地图', next: '下一关', replay: '再玩一次', restart: '重新开始本关', paused: '暂停中',
    levelNames: ['青青草地', '蘑菇森林', '回声山洞', '云朵天空', '猫头鹰高塔'],
    levelTags: ['加法 · 图形', '减法 · 规律', '找规律', '认图形', '综合挑战'],
    locked: '还没解锁',
    pAdd: '算一算，问号是几？', pMissing: '方框里应该填几？', pPatNum: '找规律：问号是几？',
    pPatShape: '找规律：问号处是什么？', pShapeId: '哪一个是{name}？', pShapeSides: '这个图形有几条边？',
    pShapeCount: '数一数，有几个{name}？',
    bump: '↑ 跳起来，顶一顶正确答案！',
    praise: ['太棒了！', '答对啦！', '真聪明！', '好厉害！', '你真行！'],
    tryAgain: '再想一想～',
    hAddSmall: '从 {a} 开始，往后数 {b} 个。',
    hAddTens: '先算 {a} + {t} = {m}，再加 {o}。',
    hAddTensOnly: '加 {t}，就是多了 {k} 个十。',
    hAddMake10: '凑十：{a} + {x} = {m}，还要再加 {r}。',
    hSubSmall: '从 {a} 开始，往回数 {b} 个。',
    hSubTens: '先算 {a} − {t} = {m}，再减 {o}。',
    hSubTensOnly: '减 {t}，就是少了 {k} 个十。',
    hSubBreak10: '破十：{a} − {x} = {m}，还要再减 {r}。',
    hMissing: '想一想：{a} 加几等于 {c}？',
    hStepUp: '每次都多 {k}。', hStepDown: '每次都少 {k}。',
    hRepeat: '重复的一组是：',
    hSides: '沿着边，用手指一条一条数。',
    hCount: '用手指一个一个点着数，数过的记住哦。',
    shapeDesc: { circle: '圆圆的，没有角。', triangle: '有 3 条边、3 个角。', square: '4 条边一样长，4 个直角。',
      rectangle: '4 条边，两条长、两条短。', pentagon: '有 5 条边。', hexagon: '有 6 条边，像蜂巢。',
      diamond: '4 条边一样长，斜斜地站着。' },
    doneTitle: '回到家啦！', accuracy: '一次答对', carrotsGot: '胡萝卜',
    mistakes: '需要再练练：', noMistakes: '全部一次答对，太了不起了！',
    rest: '今天已经玩了 {m} 分钟啦，休息一下眼睛吧！',
    fellHint: '先答对问题，桥就会出现哦！',
    gateTitle: '家长验证', gateAsk: '请输入 {a} × {b} 的结果', ok: '确定', wrongGate: '答案不对哦',
    sLang: '语言', sVoice: '语音读题', sSound: '音效', sMax: '数字范围', sTopics: '练习内容',
    sSession: '游戏时长提醒', sUnlock: '解锁全部关卡', sReset: '清除进度', off: '关闭', min: '分钟',
    within: '{n} 以内', tAdd: '加法', tSub: '减法', tPattern: '找规律', tShape: '认图形',
    report: '学习报告', rTopic: '内容', rTotal: '题数', rFirst: '一次答对率', save: '保存',
    repeatVoice: '再听一遍', pause: '暂停', resetDone: '进度已清除', diff: '当前难度',
    controls: '电脑：← → 移动，空格 / ↑ 跳跃（在空中按住可以用耳朵滑翔），Esc 暂停。平板：屏幕按钮。',
    eventNames: { rain: '胡萝卜雨！', bounce: '蹦蹦时刻！', bubbles: '数字泡泡！', moon: '月球漫步！' },
    eventTips: { rain: '快接住天上掉下来的胡萝卜！', bounce: '地面变成蹦蹦床啦！', bubbles: '从小到大，按顺序碰泡泡！', moon: '身体轻飘飘，跳得好高！' },
    bubblesDone: '全都数对啦！', cloverGot: '找到四叶草！', clovers: '四叶草', sMusic: '背景音乐',
    studio: '← Btuu Studio 布兔游戏工作室',
  },
  en: {
    title: 'Btuu Bunny: Number Hop', subtitle: 'Run, jump and think — help Bubu the bunny get home to the Carrot Cottage!',
    play: 'Start adventure', levels: 'Choose level', parents: 'For parents', back: 'Back', resume: 'Resume',
    map: 'Level map', next: 'Next level', replay: 'Play again', restart: 'Restart level', paused: 'Paused',
    levelNames: ['Green Meadow', 'Mushroom Forest', 'Echo Cave', 'Cloud Sky', 'Owl Tower'],
    levelTags: ['Addition · Shapes', 'Subtraction · Patterns', 'Patterns', 'Shapes', 'Mixed challenge'],
    locked: 'Locked',
    pAdd: 'What number is the "?"', pMissing: 'What number goes in the box?', pPatNum: 'Find the pattern: what is "?"',
    pPatShape: 'Find the pattern: what goes in "?"', pShapeId: 'Which one is the {name}?',
    pShapeSides: 'How many sides does this shape have?', pShapeCount: 'Count them: how many {name}s?',
    bump: '↑ Jump and bump the right answer!',
    praise: ['Awesome!', 'You got it!', 'So smart!', 'Great job!', 'Well done!'],
    tryAgain: "Let's think again~",
    hAddSmall: 'Start at {a} and count on {b} more.',
    hAddTens: 'First {a} + {t} = {m}, then add {o}.',
    hAddTensOnly: 'Adding {t} means {k} more tens.',
    hAddMake10: 'Make ten: {a} + {x} = {m}, then add {r} more.',
    hSubSmall: 'Start at {a} and count back {b}.',
    hSubTens: 'First {a} − {t} = {m}, then take away {o}.',
    hSubTensOnly: 'Taking away {t} means {k} fewer tens.',
    hSubBreak10: 'Back to ten: {a} − {x} = {m}, then take away {r} more.',
    hMissing: 'Think: {a} plus what makes {c}?',
    hStepUp: 'It goes up by {k} each time.', hStepDown: 'It goes down by {k} each time.',
    hRepeat: 'The repeating group is:',
    hSides: 'Trace each side with your finger and count.',
    hCount: 'Point to each one as you count.',
    shapeDesc: { circle: 'Round, with no corners.', triangle: '3 sides and 3 corners.', square: '4 equal sides and 4 square corners.',
      rectangle: '4 sides: two long, two short.', pentagon: '5 sides.', hexagon: '6 sides, like a honeycomb.',
      diamond: '4 equal sides, standing on a corner.' },
    doneTitle: 'Home sweet home!', accuracy: 'Right on first try', carrotsGot: 'Carrots',
    mistakes: 'Worth another look:', noMistakes: 'Every answer right on the first try — amazing!',
    rest: 'You have played for {m} minutes. Time to rest your eyes!',
    fellHint: 'Answer the question first and the bridge will appear!',
    gateTitle: 'Grown-ups only', gateAsk: 'Please enter {a} × {b}', ok: 'OK', wrongGate: 'Not quite.',
    sLang: 'Language', sVoice: 'Read questions aloud', sSound: 'Sound effects', sMax: 'Number range', sTopics: 'Topics',
    sSession: 'Play-time reminder', sUnlock: 'Unlock all levels', sReset: 'Reset progress', off: 'Off', min: 'min',
    within: 'Up to {n}', tAdd: 'Addition', tSub: 'Subtraction', tPattern: 'Patterns', tShape: 'Shapes',
    report: 'Learning report', rTopic: 'Topic', rTotal: 'Questions', rFirst: 'First-try correct', save: 'Save',
    repeatVoice: 'Hear again', pause: 'Pause', resetDone: 'Progress cleared', diff: 'Current difficulty',
    controls: 'Keyboard: ← → move, Space / ↑ jump (hold in the air to glide), Esc pause. Tablet: on-screen buttons.',
    eventNames: { rain: 'Carrot Rain!', bounce: 'Bouncy Time!', bubbles: 'Number Bubbles!', moon: 'Moon Walk!' },
    eventTips: { rain: 'Catch the falling carrots!', bounce: 'The ground is a trampoline!', bubbles: 'Pop the bubbles in order, smallest first!', moon: 'So light! Jump sky-high!' },
    bubblesDone: 'You counted them all!', cloverGot: 'A lucky clover!', clovers: 'Clovers', sMusic: 'Music',
    studio: '← Btuu Studio',
  },
};
const SPEAK_OP = { zh: { '+': '加', '−': '减', '=': '等于', ',': '，' }, en: { '+': 'plus', '−': 'minus', '=': 'equals', ',': ',' } };
const SHAPE_NAME = {
  zh: { circle: '圆形', triangle: '三角形', square: '正方形', rectangle: '长方形', pentagon: '五边形', hexagon: '六边形', diamond: '菱形', star: '星星', heart: '爱心' },
  en: { circle: 'circle', triangle: 'triangle', square: 'square', rectangle: 'rectangle', pentagon: 'pentagon', hexagon: 'hexagon', diamond: 'rhombus', star: 'star', heart: 'heart' },
};
const SIDES = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6, diamond: 4 };
const S = () => STR[settings.lang];
const fmt = (s, a) => s.replace(/\{(\w+)\}/g, (_, k) => (a && a[k] !== undefined ? a[k] : ''));

// ====================== helpers ======================
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const N = v => ({ t: 'n', v }), OP = v => ({ t: 'op', v }), BL = () => ({ t: 'blank' }), SH = (s, c) => ({ t: 'sh', s, c }), TX = v => ({ t: 'txt', v });
const COLORS = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043', '#26c6da'];

// ====================== question generation ======================
function numChoices(ans, extra = [], near = false) {
  const max = settings.maxNum;
  const ok = v => v >= 0 && v <= max && v !== ans;
  const base = near ? [ans - 1, ans + 1, ans + 2, ans - 2] : [ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans - 2];
  const pool = [...new Set([...extra.filter(ok), ...shuffle(base.filter(ok))])].slice(0, 2);
  for (let k = 3; pool.length < 2 && k < 200; k++) for (const v of [ans + k, ans - k]) if (pool.length < 2 && ok(v) && !pool.includes(v)) pool.push(v);
  const answers = shuffle([ans, ...pool]);
  return { answers: answers.map(N), correct: answers.indexOf(ans) };
}

function addPair(d) {
  const M = settings.maxNum;
  for (let i = 0; i < 400; i++) {
    let a, b;
    if (d === 1) { const top = Math.min(20, M); a = R(1, top - 1); b = R(1, top - a); }
    else {
      a = R(10, M - 1); const room = M - a; if (room < 1) continue;
      b = Math.random() < 0.5 ? R(1, Math.min(9, room)) : R(1, room);
    }
    const carry = (a % 10) + (b % 10) >= 10;
    if (d === 2 && carry) continue;
    if (d === 3 && !carry) continue;
    return [a, b];
  }
  return [R(1, 5), R(1, 4)];
}
function subPair(d) {
  const M = settings.maxNum;
  for (let i = 0; i < 400; i++) {
    let a, b;
    if (d === 1) { a = R(2, Math.min(20, M)); b = R(1, a); }
    else { a = R(11, M); b = Math.random() < 0.5 ? R(1, 9) : R(1, a - 1); }
    const borrow = (a % 10) < (b % 10);
    if (d === 2 && borrow) continue;
    if (d === 3 && !borrow) continue;
    return [a, b];
  }
  return [R(5, 9), R(1, 4)];
}
// Hints return { text, line }: line = number-line jumps that mirror the strategy in the text.
// pts are the stops along the way; the last stop is the answer and is drawn as "?".
const jump = (sign, v) => (sign > 0 ? '+' : '−') + v;
function addHint(a, b) {
  const s = S();
  if (b >= 10) {
    const t = b - (b % 10), o = b % 10;
    return o === 0
      ? { text: fmt(s.hAddTensOnly, { t, k: t / 10 }), line: { pts: [a, a + t], labels: [jump(1, t)] } }
      : { text: fmt(s.hAddTens, { a, t, m: a + t, o }), line: { pts: [a, a + t, a + b], labels: [jump(1, t), jump(1, o)] } };
  }
  const x = 10 - (a % 10);
  if ((a % 10) + b > 10) // make ten (only when something is left over, otherwise the hint would give the answer away)
    return { text: fmt(s.hAddMake10, { a, x, m: a + x, r: b - x }), line: { pts: [a, a + x, a + b], labels: [jump(1, x), jump(1, b - x)] } };
  return { text: fmt(s.hAddSmall, { a, b }), line: { pts: [a, a + b], labels: [jump(1, b)] } };
}
function subHint(a, b) {
  const s = S();
  if (b >= 10) {
    const t = b - (b % 10), o = b % 10;
    return o === 0
      ? { text: fmt(s.hSubTensOnly, { t, k: t / 10 }), line: { pts: [a, a - t], labels: [jump(-1, t)] } }
      : { text: fmt(s.hSubTens, { a, t, m: a - t, o }), line: { pts: [a, a - t, a - b], labels: [jump(-1, t), jump(-1, o)] } };
  }
  const x = a % 10;
  if (x < b && x > 0 && a > 10)
    return { text: fmt(s.hSubBreak10, { a, x, m: a - x, r: b - x }), line: { pts: [a, a - x, a - b], labels: [jump(-1, x), jump(-1, b - x)] } };
  return { text: fmt(s.hSubSmall, { a, b }), line: { pts: [a, a - b], labels: [jump(-1, b)] } };
}

const TOPIC_OF = { add: 'add', missing: 'add', sub: 'sub', pattern: 'pattern', shape: 'shape' };
function resolveKind(k) {
  let en = Object.keys(settings.topics).filter(t => settings.topics[t]);
  if (!en.length) en = ['add', 'sub', 'pattern', 'shape'];
  if (k === 'mix') k = pick(en.concat(en.includes('add') ? ['missing'] : []));
  if (!en.includes(TOPIC_OF[k])) k = pick(en);
  return k;
}

function makeQuestion(kind, d) {
  const s = S(), names = SHAPE_NAME[settings.lang];
  let q;
  switch (kind) {
    case 'add': {
      const [a, b] = addPair(d), c = a + b, carry = (a % 10) + (b % 10) >= 10;
      q = { prompt: s.pAdd, tokens: [N(a), OP('+'), N(b), OP('='), BL()], ...numChoices(c, carry ? [c - 10] : []), hint: addHint(a, b) };
      break;
    }
    case 'sub': {
      const [a, b] = subPair(d), c = a - b, borrow = (a % 10) < (b % 10);
      q = { prompt: s.pAdd, tokens: [N(a), OP('−'), N(b), OP('='), BL()], ...numChoices(c, borrow ? [c + 10] : []), hint: subHint(a, b) };
      break;
    }
    case 'missing': {
      const [a, b] = addPair(d), c = a + b;
      q = { prompt: s.pMissing, tokens: [N(a), OP('+'), BL(), OP('='), N(c)], ...numChoices(b), hint: { text: fmt(s.hMissing, { a, c }), line: { pts: [a, c], labels: ['+?'], jumpUnknown: true } } };
      break;
    }
    case 'pattern':
      q = (Math.random() < 0.5) ? patternNumber(d) : patternShape(d);
      break;
    case 'shape': {
      const r = Math.random();
      q = r < 0.4 ? shapeIdentify(d) : r < 0.7 ? shapeSides(d) : shapeCount(d);
      break;
    }
    default: return makeQuestion('add', d);
  }
  q.kind = kind; q.topic = TOPIC_OF[kind];
  // speech + report label
  const sp = SPEAK_OP[settings.lang];
  const isNumeric = q.tokens.every(t => t.t === 'n' || t.t === 'op' || t.t === 'blank');
  const spoken = isNumeric ? q.tokens.map(t => t.t === 'n' ? t.v : t.t === 'op' ? sp[t.v] : (settings.lang === 'zh' ? '几' : 'what')).join(' ') : '';
  q.say = q.prompt.replace(/"/g, '') + ' ' + spoken;
  q.label = isNumeric ? q.tokens.map(t => t.t === 'n' ? t.v : t.t === 'op' ? t.v : '?').join(' ') : q.prompt;
  const ans = q.answers[q.correct];
  q.answerLabel = ans.t === 'n' ? String(ans.v) : names[ans.s];
  return q;
}

function patternNumber(d) {
  const s = S(), M = settings.maxNum;
  const steps = d === 1 ? [1, 2] : d === 2 ? [2, 3, 5, 10] : [3, 4, 5, 10, -2, -3, -5, -10];
  for (let i = 0; i < 100; i++) {
    const step = pick(steps), span = Math.abs(step) * 4;
    if (span > M) continue;
    const start = step > 0 ? R(0, d === 1 ? Math.min(10, M - span) : M - span) : R(span, M);
    const seq = [0, 1, 2, 3, 4].map(k => start + k * step);
    const blank = d === 1 ? 4 : R(1, 4);
    const tokens = [];
    seq.forEach((v, k) => { if (k) tokens.push(OP(',')); tokens.push(k === blank ? BL() : N(v)); });
    const ans = seq[blank];
    return { prompt: s.pPatNum, tokens, ...numChoices(ans, [ans + step, ans - step].filter(v => !seq.includes(v) || v === ans)),
      hint: { text: fmt(step > 0 ? s.hStepUp : s.hStepDown, { k: Math.abs(step) }) } };
  }
  return { prompt: s.pPatNum, tokens: [N(2), OP(','), N(4), OP(','), N(6), OP(','), BL()], ...numChoices(8), hint: { text: fmt(s.hStepUp, { k: 2 }) } };
}

function patternShape(d) {
  const s = S();
  const units = d === 1 ? ['AB'] : d === 2 ? ['ABC', 'AAB', 'AB'] : ['ABB', 'AABB', 'ABC', 'ABAC'];
  const u = pick(units), letters = [...new Set(u)];
  const shapes = shuffle(['circle', 'triangle', 'square', 'star', 'heart', 'diamond']);
  const cols = shuffle(COLORS.slice());
  const map = {}; letters.forEach((L, i) => { map[L] = SH(shapes[i], cols[i]); });
  const showN = Math.max(6, u.length * 2);
  const seq = []; for (let i = 0; i <= showN; i++) seq.push(map[u[i % u.length]]);
  const ans = seq[showN];
  const others = letters.map(L => map[L]).filter(t => t !== ans);
  others.push(SH(shapes[letters.length], cols[letters.length]));
  const answers = shuffle([ans, ...shuffle(others).slice(0, 2)]);
  return { prompt: s.pPatShape, tokens: seq.slice(0, showN).concat([BL()]), answers, correct: answers.indexOf(ans),
    hint: { text: s.hRepeat, tokens: u.split('').map(L => map[L]) } };
}

function shapePool(d, withCircle = true) {
  const p = ['triangle', 'square', 'rectangle'];
  if (withCircle) p.unshift('circle');
  if (d >= 2) p.push('pentagon', 'hexagon');
  if (d >= 3) p.push('diamond');
  return p;
}
function shapeIdentify(d) {
  const s = S(), pool = shuffle(shapePool(d)), target = pool[0];
  const cols = shuffle(COLORS.slice());
  const answers = shuffle([SH(target, cols[0]), SH(pool[1], cols[1]), SH(pool[2], cols[2])]);
  const name = SHAPE_NAME[settings.lang][target];
  return { prompt: fmt(s.pShapeId, { name }), tokens: [TX(name)], answers, correct: answers.findIndex(a => a.s === target),
    hint: { text: s.shapeDesc[target] } };
}
function shapeSides(d) {
  const s = S(), target = pick(shapePool(d, false));
  return { prompt: s.pShapeSides, tokens: [SH(target, pick(COLORS))], ...numChoices(SIDES[target], [], true), hint: { text: s.hSides }, big: true };
}
function shapeCount(d) {
  const s = S();
  const pool = shuffle(['triangle', 'circle', 'square', 'star', 'heart']);
  const target = pool[0];
  const k = R(2, d === 1 ? 4 : d === 2 ? 5 : 7), others = R(2, d === 1 ? 3 : 5);
  const items = [];
  for (let i = 0; i < k; i++) items.push(SH(target, pick(COLORS)));
  for (let i = 0; i < others; i++) items.push(SH(pick(pool.slice(1)), pick(COLORS)));
  const name = SHAPE_NAME[settings.lang][target];
  return { prompt: fmt(s.pShapeCount, { name }), tokens: shuffle(items), ...numChoices(k, [], true), hint: { text: s.hCount } };
}

// ====================== levels ======================
const THEMES = [
  { sky: ['#7cc8ff', '#e3f6ff'], hills: ['#a9e59a', '#73c46d'], ground: '#a0663c', dirt: '#8a5530', grass: '#5cbf4a', brick: '#e08a4f', sun: '#fff59d' },
  { sky: ['#9fe3c8', '#f1fff6'], hills: ['#5aa874', '#33804f'], ground: '#7a4e2d', dirt: '#663f22', grass: '#3f9b4a', brick: '#c0784a', sun: '#fffde7' },
  { sky: ['#3e3463', '#7b6aa6'], hills: ['#5d4e85', '#43376a'], ground: '#5b4a74', dirt: '#4a3c60', grass: '#a08fd6', brick: '#9b7bd0', sun: '#e1d9ff' },
  { sky: ['#ffc4e1', '#fff6fb'], hills: ['#ffffff', '#f1e6ff'], ground: '#c9d3ff', dirt: '#b3bff5', grass: '#ffffff', brick: '#ffb3c7', sun: '#fff59d' },
  { sky: ['#ffb877', '#fff0d1'], hills: ['#e0ad73', '#b97e45'], ground: '#8a6a4a', dirt: '#73563a', grass: '#c9a14a', brick: '#b88a5a', sun: '#fff3c4' },
];
// Segment plans. ':clover' hides one of the level's three lucky clovers in that segment.
// Safety rules: nothing that launches the bunny (shroom, fluff, bell) sits right before a pit,
// and bridge pits are 10 tiles wide so they cannot be crossed by jump + glide before the question is solved.
const LEVELS = [
  { theme: 0, bell: 'rain', plan: ['flat:6', 'crate', 'plat', 'gate:add', 'steps:clover', 'enemy', 'bridge:add', 'shroom:clover', 'pitp', 'gate:shape', 'bell', 'enemy', 'bridge:pattern', 'crate:clover', 'pit', 'gate:add', 'goal'] },
  { theme: 1, bell: 'bounce', plan: ['flat:6', 'enemy', 'gate:sub', 'shroom:clover', 'pit', 'bridge:add', 'steps', 'enemy2', 'gate:sub', 'bell', 'enemy', 'bridge:pattern', 'fluff:clover', 'pitp', 'crate:clover', 'gate:missing', 'goal'] },
  { theme: 2, bell: 'bubbles', plan: ['flat:6', 'crate', 'gate:pattern', 'plat:clover', 'enemy', 'bridge:pattern', 'steps', 'fluff:clover', 'pitp', 'gate:shape', 'bell', 'enemy2', 'bridge:pattern', 'shroom:clover', 'gate:missing', 'goal'] },
  { theme: 3, bell: 'moon', plan: ['flat:6', 'pit', 'gate:shape', 'fluff:clover', 'pitp', 'bridge:shape', 'enemy', 'steps:clover', 'gate:pattern', 'bell', 'enemy', 'pit', 'pitp', 'bridge:shape', 'enemy2', 'crate:clover', 'gate:add', 'goal'] },
  { theme: 4, bell: 'bubbles', plan: ['flat:6', 'gate:add', 'enemy', 'shroom:clover', 'bridge:sub', 'plat', 'gate:pattern', 'pitp', 'enemy2', 'bell', 'bridge:shape', 'steps', 'fluff:clover', 'gate:missing', 'pit', 'enemy2', 'crate:clover', 'bridge:sub', 'gate:mix', 'goal'] },
];

function buildLevel(li) {
  const L = LEVELS[li], cols = [];
  const lv = { li, theme: L.theme, carrots: [], enemies: [], challenges: [], checkpoints: [], goal: null, blocks: new Map(), bumps: new Map(),
    crates: new Map(), clovers: [], shrooms: [], fluffs: [], bell: null };
  let x = 0;
  const ensure = n => { while (cols.length < n) cols.push(new Array(ROWS).fill('.')); };
  const set = (cx, cy, c) => { ensure(cx + 1); cols[cx][cy] = c; };
  const ground = (cx, top = GY) => { ensure(cx + 1); for (let y = top; y < ROWS; y++) cols[cx][y] = '#'; };
  const carrot = (cx, cy) => lv.carrots.push({ x: (cx + 0.5) * T, y: (cy + 0.5) * T, got: false });
  const flat = (n, c = true) => { for (let i = 0; i < n; i++) { ground(x + i); if (c && i % 3 === 1) carrot(x + i, GY - 2); } x += n; };
  const enemy = cx => lv.enemies.push({ x: cx * T + 5, y: GY * T - 30, w: 38, h: 30, vx: -1.1, vy: 0, dead: false, deadT: 0, onGround: false });
  const checkpoint = cx => lv.checkpoints.push({ x: cx, on: false });
  const clover = (cx, cy, inCrate = false) => { lv.clovers.push({ x: (cx + 0.5) * T, y: (cy + 0.5) * T, got: false, i: lv.clovers.length, inCrate }); return lv.clovers.length - 1; };
  const crate = (cx, cy, kind) => { set(cx, cy, 'C'); lv.crates.set(cx + ',' + cy, kind === 'clover' ? { kind, used: false, i: clover(cx, cy - 1, true) } : { kind, used: false }); };
  const addBlocks = (ch, s, offs) => offs.forEach((o, i) => { set(s + o, 6, 'A'); lv.blocks.set((s + o) + ',6', { ch, i, state: '' }); });
  checkpoint(2);
  for (const step of L.plan) {
    const [name, arg] = step.split(':');
    switch (name) {
      case 'flat': flat(+arg); break;
      case 'plat': {
        const s = x; flat(9, false);
        for (let i = 1; i <= 3; i++) { set(s + i, 7, '='); carrot(s + i, 6); }
        for (let i = 5; i <= 6; i++) { set(s + i, 4, '='); carrot(s + i, 3); }
        if (arg === 'clover') clover(s + 5.5, 1);
        break;
      }
      case 'steps': {
        const hs = [1, 1, 2, 2, 3, 3, 3, 2, 1];
        hs.forEach((h, i) => { ground(x + i, GY - h); if (i === 5) carrot(x + i, GY - h - 2); });
        if (arg === 'clover') clover(x + 5, 3);
        x += hs.length; flat(2); break;
      }
      case 'crate': { // bump-me crates: teaches the head-bump before the first question
        const s = x; flat(7, false);
        crate(s + 2, 6, 'carrot'); crate(s + 3, 6, arg === 'clover' ? 'clover' : 'carrot'); crate(s + 4, 6, 'carrot'); break;
      }
      case 'shroom': { // bounce mushroom up to a high ledge
        const s = x; flat(12, false);
        lv.shrooms.push({ x: (s + 2.5) * T, y: GY * T, t: 0 });
        for (let i = 5; i <= 8; i++) { set(s + i, 4, '='); carrot(s + i, 3); }
        if (arg === 'clover') clover(s + 6.5, 1);
        break;
      }
      case 'fluff': { // three floating dandelion puffs to bounce up, like a staircase in the air
        const s = x; flat(13, false);
        [[3, 7.2], [5.7, 5.2], [8.4, 3.2]].forEach(([dx, row], i) => { lv.fluffs.push({ x: (s + dx) * T, y0: row * T, ph: i * 1.7, pop: 0 }); carrot(s + dx - 0.5, row - 2.4); });
        if (arg === 'clover') clover(s + 10.6, 0.9);
        break;
      }
      case 'bell': { // rainbow bell: a long safe stretch where the surprise event plays out
        const s = x; flat(30, false);
        lv.bell = { x: (s + 3.5) * T, y: 8.9 * T, rung: false, type: L.bell, x0: s, x1: s + 26, swing: 0 };
        break;
      }
      case 'enemy': flat(10); enemy(x - 4); break;
      case 'enemy2': flat(14); enemy(x - 10); enemy(x - 4); break;
      case 'pit': flat(2, false); for (let i = 0; i < 3; i++) carrot(x + i, 6); ensure(x + 3); x += 3; flat(2, false); break;
      case 'pitp':
        flat(2, false); ensure(x + 6); set(x + 2, 8, '='); set(x + 3, 8, '='); carrot(x + 2, 7); carrot(x + 3, 7);
        x += 6; flat(2, false); break;
      case 'gate': {
        const s = x; flat(12, false); checkpoint(s + 1);
        const ch = { kind: arg, type: 'gate', x0: s + 2, x1: s + 10, q: null, solved: false, attempts: 0, tiles: [], solvedT: 0, showHint: false };
        addBlocks(ch, s, [3, 5, 7]);
        for (let y = 0; y < GY; y++) { set(s + 10, y, 'G'); ch.tiles.push([s + 10, y]); }
        lv.challenges.push(ch); break;
      }
      case 'bridge': {
        const s = x; flat(9, false); checkpoint(s + 1);
        const ch = { kind: arg, type: 'bridge', x0: s + 1, x1: s + 19, q: null, solved: false, attempts: 0, tiles: [], solvedT: 0, showHint: false };
        addBlocks(ch, s, [2, 4, 6]);
        ensure(s + 19);
        for (let i = 9; i < 19; i++) { set(s + i, GY, 'b'); ch.tiles.push([s + i, GY]); }
        x = s + 19; flat(3, false);
        lv.challenges.push(ch); break;
      }
      case 'goal': { const s = x; flat(14, false); lv.goal = { x: s + 7 }; break; }
    }
  }
  lv.W = cols.length;
  lv.grid = [];
  for (let y = 0; y < ROWS; y++) lv.grid.push(cols.map(c => c[y]));
  return lv;
}

// ====================== audio & speech ======================
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(f, d, type = 'square', vol = 0.06, f2 = null, delay = 0) {
  if (!settings.sound) return;
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + 0.02);
}
const sfx = {
  jump: () => tone(420, 0.16, 'square', 0.04, 760),
  carrot: () => { tone(988, 0.07, 'square', 0.035); tone(1319, 0.12, 'square', 0.035, null, 0.06); },
  correct: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.09, null, i * 0.09)),
  wrong: () => { tone(330, 0.18, 'triangle', 0.08, 220); tone(262, 0.25, 'triangle', 0.08, 196, 0.16); },
  stomp: () => tone(260, 0.15, 'square', 0.06, 90),
  hurt: () => tone(500, 0.3, 'sawtooth', 0.05, 140),
  bump: () => tone(150, 0.08, 'square', 0.05),
  flag: () => { tone(660, 0.1, 'triangle', 0.07); tone(880, 0.15, 'triangle', 0.07, null, 0.1); },
  win: () => [523, 587, 659, 784, 880, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, null, i * 0.11)),
  boing: () => tone(190, 0.24, 'sine', 0.1, 560),
  clover: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, null, i * 0.07)),
  bell: () => [1047, 1319, 1568, 2093, 1568, 2093].forEach((f, i) => tone(f, 0.3, 'sine', 0.08, null, i * 0.1)),
  pop: n => tone(523 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][n % 8] / 12), 0.14, 'triangle', 0.09),
};

// Background music: tiny original loops, synthesised on the fly (no audio files).
// mel = 32 eighth-notes as scale degrees ('-' = rest); bass = one root per bar, in semitones.
const SONGS = [
  { root: 262, bpm: 126, scale: [0, 2, 4, 7, 9], mel: '0-24-42-4-57-54-2-45-42-0-2-4---', bass: [0, -3, 5, 7] },
  { root: 196, bpm: 120, scale: [0, 2, 4, 7, 9], mel: '4-4-5-4-2-2-4-2-0-2-4-5-4---2---', bass: [0, 5, -3, 7] },
  { root: 220, bpm: 104, scale: [0, 3, 5, 7, 10], mel: '0---3-5-7---5-3-5---7-9-7-5-3---', bass: [0, -2, -4, -5] },
  { root: 175, bpm: 112, scale: [0, 2, 4, 7, 9], mel: '7-5-4-5-7---9---7-5-4-2-4---5---', bass: [0, 5, 0, 7] },
  { root: 147, bpm: 132, scale: [0, 2, 4, 7, 9], mel: '0-0-2-4-5-4-2-4-5-5-7-9-7-5-4---', bass: [0, -3, 5, 7] },
];
const music = { step: 0, next: 0 };
function mnote(f, t0, d, type, vol) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + d + 0.03);
}
function musicTick() {
  if (state !== 'play' || !settings.music || !lv || !actx || actx.state !== 'running') { music.next = 0; return; }
  const song = SONGS[lv.theme], spb = 30 / (song.bpm * (event ? 1.3 : 1)), now = actx.currentTime;
  if (music.next < now) music.next = now + 0.05;
  while (music.next < now + 0.3) {
    const i = music.step % 32, c = song.mel[i];
    if (c !== '-') { const d = +c; mnote(song.root * (event ? 2 : 1) * Math.pow(2, (song.scale[d % 5] + 12 * Math.floor(d / 5)) / 12), music.next, spb * 1.7, 'triangle', 0.03); }
    if (i % 4 === 0) mnote(song.root / 2 * Math.pow(2, song.bass[i >> 3] / 12), music.next, spb * 3.4, 'sine', 0.045);
    music.step++; music.next += spb;
  }
}
setInterval(musicTick, 100);
// Prefer a clear voice in the right language: natural/neural voices first, then local ones.
function pickVoice(lang) {
  const all = speechSynthesis.getVoices() || [];
  const exact = all.filter(v => (lang === 'zh' ? /^zh[-_](CN|Hans)/i : /^en[-_]US/i).test(v.lang));
  const pool = exact.length ? exact : all.filter(v => new RegExp('^' + lang, 'i').test(v.lang));
  return pool.find(v => /natural|neural|premium|enhanced/i.test(v.name)) || pool.find(v => v.localService) || pool[0] || null;
}
function speak(text) {
  if (!settings.voice || !('speechSynthesis' in window) || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = settings.lang === 'zh' ? 'zh-CN' : 'en-US'; u.rate = 0.9; u.pitch = 1.15;
    const v = pickVoice(settings.lang); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}

// ====================== game state ======================
let state = 'menu'; // menu | play | paused | done
let lv = null, player = null, cam = { x: 0 }, time = 0;
let particles = [], floaters = [], activeCh = null, lastCP = null, hearts = 3;
let event = null, shake = 0; // event = the rainbow-bell surprise currently running
let run = null; // per-level stats
const session = { playSec: 0 };
const keys = {}; const touch = { left: false, right: false, jump: false };
let jumpQueued = false;

function newPlayer(cp) { return { x: cp.x * T + 8, y: GY * T - 58, w: 30, h: 58, vx: 0, vy: 0, onGround: false, facing: 1, inv: 0, coyote: 0, jumpBuf: 0, squash: 0, glide: GLIDE_T, gliding: false, autoHold: false, combo: 0 }; }

function startLevel(li) {
  lv = buildLevel(li);
  lastCP = lv.checkpoints[0]; lastCP.on = true;
  player = newPlayer(lastCP);
  cam.x = 0; particles = []; floaters = []; activeCh = null; hearts = 3; event = null; shake = 0; music.step = 0;
  for (const c of lv.clovers) c.old = !!((progress.clovers[li] || 0) & (1 << c.i));
  run = { li, carrots: 0, results: [], done: false };
  state = 'play'; hideOverlay(); setHud(true);
}

function solid(tx, ty) {
  if (tx < 0 || tx >= lv.W) return true;
  if (ty >= ROWS) return false;
  const c = lv.grid[Math.max(0, ty)][tx];
  return c === '#' || c === '=' || c === 'G' || c === 'A' || c === 'B' || c === 'C';
}
function collideX(e) {
  const top = Math.floor(e.y / T), bot = Math.floor((e.y + e.h - 0.01) / T);
  if (e.vx > 0) {
    const tx = Math.floor((e.x + e.w) / T);
    for (let ty = top; ty <= bot; ty++) if (solid(tx, ty)) { e.x = tx * T - e.w - 0.01; return true; }
  } else if (e.vx < 0) {
    const tx = Math.floor(e.x / T);
    for (let ty = top; ty <= bot; ty++) if (solid(tx, ty)) { e.x = (tx + 1) * T; return true; }
  }
  return false;
}
function collideY(e) {
  const l = Math.floor(e.x / T), r = Math.floor((e.x + e.w - 0.01) / T);
  if (e.vy > 0) {
    const ty = Math.floor((e.y + e.h) / T);
    for (let tx = l; tx <= r; tx++) if (solid(tx, ty)) { e.y = ty * T - e.h; e.vy = 0; e.onGround = true; return null; }
  } else if (e.vy < 0) {
    const ty = Math.floor(e.y / T); let hit = null, best = 1e9;
    for (let tx = l; tx <= r; tx++) if (solid(tx, ty)) {
      const dd = Math.abs((tx + 0.5) * T - (e.x + e.w / 2));
      if (dd < best) { best = dd; hit = { tx, ty }; }
    }
    if (hit) { e.y = (ty + 1) * T; e.vy = 0; return hit; }
  }
  return null;
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function burst(x, y, n, colors, spd = 4, size = 6) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = Math.random() * spd + 1;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 40 + Math.random() * 30, c: pick(colors), s: size * (0.5 + Math.random()) });
  }
}
function floater(text, x, y, color = '#fff') { floaters.push({ text, x, y, life: 80, color }); }
const dust = (x, y) => burst(x, y, 5, ['#ffffff', '#eeeeee', '#e0d6c8'], 1.4, 4);

function gotClover(c, x, y) {
  c.got = true;
  progress.clovers[lv.li] = (progress.clovers[lv.li] || 0) | (1 << c.i); saveProgress();
  sfx.clover(); floater('🍀 ' + S().cloverGot, x, y - 24, '#c8e6c9'); speak(S().cloverGot);
  burst(x, y, 24, ['#66bb6a', '#a5d6a7', '#ffeb3b'], 5, 6);
}
function openCrate(cr, tx, ty) {
  if (cr.used) { sfx.bump(); return; }
  cr.used = true;
  const x = (tx + 0.5) * T, y = ty * T;
  if (cr.kind === 'clover') gotClover(lv.clovers[cr.i], x, y - 10);
  else { run.carrots += 2; sfx.carrot(); floater('+2 🥕', x, y - 10, '#ffb74d'); burst(x, y, 8, ['#ff9800', '#ffb74d', '#7cb342'], 3, 5); }
}

// ---- rainbow bell events: a short surprise that changes the rules for a while ----
function startEvent(b) {
  b.rung = true; b.swing = 60;
  const type = b.type, s = S();
  event = { type, t: 0, dur: type === 'bubbles' ? 1500 : 840, x0: b.x0 * T, x1: b.x1 * T, items: [] };
  const X0 = b.x + 3 * T, X1 = b.x1 * T - T;
  if (type === 'moon' || type === 'bounce') { // carrots high in the sky, only reachable during the event
    const mid = type === 'moon' ? 150 : 210, amp = type === 'moon' ? 90 : 70;
    for (let x = X0, i = 0; x < X1; x += 42, i++) event.items.push({ k: 'c', x, y: mid + Math.sin(i * 0.7) * amp, rest: true });
    if (type === 'bounce') { player.vy = -15; player.onGround = false; player.autoHold = true; player.coyote = 0; }
  } else if (type === 'bubbles') { // skip-counting: pop the numbers in order
    const d = progress.diff, M = settings.maxNum, n = d === 1 ? 6 : 8;
    const opts = (d === 1 ? [1, 2] : d === 2 ? [2, 5, 10] : [3, 4, 5, 10]).filter(k => k * n <= M);
    const step = opts.length ? pick(opts) : (2 * n <= M ? 2 : 1);
    const start = d === 1 ? step : step * R(1, Math.max(1, Math.floor(M / step) - n + 1));
    const slots = shuffle([...Array(n).keys()]);
    event.seq = []; event.next = 0; event.idle = 0;
    for (let i = 0; i < n; i++) {
      const v = start + i * step, sl = slots[i];
      event.seq.push(v);
      event.items.push({ k: 'b', i, v, x: X0 + (sl >> 1) * 2.3 * T, y: sl % 2 ? 300 : 392, wob: 0 });
    }
  }
  sfx.bell(); shake = 8; speak(s.eventNames[type] + ' ' + s.eventTips[type]);
  burst(b.x, b.y, 40, RAINBOW, 7, 7);
}
function endEvent() {
  for (const it of event.items) if (!it.got && !it.popped) burst(it.x, it.y, 3, ['#ffffff', '#ffe082'], 2, 4);
  event = null;
}
function updateEvent(pcx, pcy) {
  const ev = event; ev.t++;
  if (ev.t % 3 === 0) particles.push({ x: cam.x + Math.random() * VW, y: Math.random() * 320, vx: 0, vy: 0.3, life: 34, c: pick(RAINBOW), s: 5 });
  if (ev.type === 'rain' && ev.t % 7 === 0 && ev.t < ev.dur - 150)
    ev.items.push({ k: 'c', x: clamp(cam.x + 30 + Math.random() * (VW - 60), ev.x0 + 20, ev.x1 + 3 * T), y: -20, vy: 3 + Math.random() * 2, rest: false });
  for (const it of ev.items) {
    if (it.got || it.popped) continue;
    if (it.k === 'c') {
      if (!it.rest) { it.y += it.vy; if (it.y > GY * T - 18) { it.y = GY * T - 18; it.rest = true; } }
      if (Math.abs(it.x - pcx) < 30 && Math.abs(it.y - pcy) < 44) { it.got = true; run.carrots++; sfx.carrot(); burst(it.x, it.y, 5, ['#ff9800', '#ffb74d', '#7cb342'], 2, 4); }
    } else {
      if (it.wob > 0) it.wob--;
      const by = it.y + Math.sin(time * 0.05 + it.i) * 6;
      if (Math.abs(it.x - pcx) < 36 && Math.abs(by - pcy) < 50) {
        if (it.i === ev.next) {
          it.popped = true; ev.next++; ev.idle = 0; run.carrots += 2;
          sfx.pop(it.i); floater(String(it.v), it.x, by - 20, '#b3e5fc'); burst(it.x, by, 14, ['#81d4fa', '#e1f5fe', '#ffffff'], 4, 5);
          if (ev.next === ev.seq.length) {
            run.carrots += 5; sfx.correct(); shake = 6; speak(S().bubblesDone);
            floater(S().bubblesDone + ' +5 🥕', pcx, pcy - 70, '#ffeb3b'); burst(pcx, pcy - 40, 50, RAINBOW, 7, 7);
            ev.t = Math.max(ev.t, ev.dur - 100);
          } else speak(String(it.v));
        } else if (it.wob === 0) { it.wob = 30; sfx.bump(); }
      }
    }
  }
  if (ev.type === 'bubbles') ev.idle++;
  if (ev.t >= ev.dur || pcx > ev.x1 + T * 0.5 || pcx < ev.x0 - T) endEvent();
}

function onBump(tx, ty) {
  lv.bumps.set(tx + ',' + ty, 10);
  const crate = lv.crates.get(tx + ',' + ty);
  if (crate) { openCrate(crate, tx, ty); return; }
  const info = lv.blocks.get(tx + ',' + ty);
  if (!info) { sfx.bump(); return; }
  const ch = info.ch;
  if (ch.solved || !ch.q || info.state === 'wrong') { sfx.bump(); return; }
  const first = ch.attempts === 0; ch.attempts++;
  const correct = info.i === ch.q.correct;
  if (first) recordResult(ch.q, correct);
  const bx = (tx + 0.5) * T, by = ty * T;
  if (correct) {
    ch.solved = true; info.state = 'right'; ch.solvedT = 0;
    sfx.correct(); shake = 5;
    const praise = pick(S().praise);
    floater(praise, bx, by - 10, '#ffeb3b'); speak(praise);
    burst(bx, by, 40, ['#ffeb3b', '#ff7043', '#66bb6a', '#42a5f5', '#ab47bc'], 6, 7);
    run.carrots += 3; floater('+3 🥕', player.x + 15, player.y - 30, '#ffb74d');
    if (ch.type === 'gate') {
      for (const [gx, gy] of ch.tiles) { lv.grid[gy][gx] = '.'; if (gy % 2 === 0) burst((gx + 0.5) * T, (gy + 0.5) * T, 3, ['#8d6e63', '#a1887f', '#6d4c41'], 3, 8); }
    } else ch.bridgeQ = ch.tiles.slice();
  } else {
    info.state = 'wrong'; if (!ch.showHint) ch.hintT = time; ch.showHint = true;
    sfx.wrong();
    floater(S().tryAgain, bx, by - 10, '#e1bee7');
    speak(S().tryAgain + ' ' + ch.q.hint.text);
  }
}

function recordResult(q, ok) {
  run.results.push({ label: q.label, answer: q.answerLabel, ok, topic: q.topic });
  const st = progress.stats[q.topic] || (progress.stats[q.topic] = { n: 0, ok: 0 });
  st.n++; if (ok) st.ok++;
  if (ok) { progress.miss = 0; progress.streak++; if (progress.streak >= 3) { progress.diff = Math.min(3, progress.diff + 1); progress.streak = 0; } }
  else { progress.streak = 0; progress.miss++; if (progress.miss >= 2) { progress.diff = Math.max(1, progress.diff - 1); progress.miss = 0; } }
  saveProgress();
}

function hurt(fromX) {
  if (player.inv > 0) return;
  hearts--; player.inv = 90; sfx.hurt(); shake = 7;
  player.vx = player.x < fromX ? -6 : 6; player.vy = -7;
  if (hearts <= 0) respawn(true);
}
function respawn(refill) {
  if (refill || hearts <= 0) hearts = 3;
  const cp = lastCP;
  Object.assign(player, newPlayer(cp), { inv: 60 });
}

function finishLevel() {
  if (run.done) return;
  run.done = true; state = 'done'; setHud(false);
  const n = run.results.length, ok = run.results.filter(r => r.ok).length;
  const acc = n ? ok / n : 1, stars = acc >= 0.9 ? 3 : acc >= 0.6 ? 2 : 1;
  progress.stars[run.li] = Math.max(progress.stars[run.li] || 0, stars);
  progress.unlocked = Math.max(progress.unlocked, Math.min(LEVELS.length, run.li + 2));
  saveProgress();
  sfx.win(); speak(S().doneTitle);
  showDone(stars, ok, n);
}

// ====================== update ======================
function update() {
  time++;
  if (state !== 'play') return;
  session.playSec += 1 / 60;
  const p = player;
  const left = keys.ArrowLeft || keys.KeyA || touch.left;
  const right = keys.ArrowRight || keys.KeyD || touch.right;
  const held = keys.Space || keys.ArrowUp || keys.KeyW || keys.KeyK || touch.jump;
  const acc = p.onGround ? 0.9 : 0.6, MAX = 4.6;
  if (left && !right) { p.vx = Math.max(p.vx - acc, -MAX); p.facing = -1; }
  else if (right && !left) { p.vx = Math.min(p.vx + acc, MAX); p.facing = 1; }
  else { p.vx *= p.onGround ? 0.72 : 0.94; if (Math.abs(p.vx) < 0.1) p.vx = 0; }
  if (jumpQueued) { p.jumpBuf = 8; jumpQueued = false; }
  if (p.jumpBuf > 0) p.jumpBuf--;
  if (p.onGround) p.coyote = 6; else if (p.coyote > 0) p.coyote--;
  if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = -13.2; p.jumpBuf = 0; p.coyote = 0; p.onGround = false; p.squash = -1; sfx.jump(); dust(p.x + p.w / 2, p.y + p.h); }
  const G = event && event.type === 'moon' ? 0.4 : 1;
  p.vy += ((p.vy < 0 && (held || p.autoHold)) ? 0.5 : 0.85) * G;
  if (p.vy >= 0) p.autoHold = false;
  // ear glide: keep holding jump while falling to float down slowly (limited per jump)
  p.gliding = false;
  if (held && !p.onGround && p.coyote === 0 && p.vy > GLIDE_V && p.glide > 0) { p.vy = GLIDE_V; p.glide--; p.gliding = true; }
  if (p.vy > 13) p.vy = 13;
  p.x += p.vx; if (collideX(p)) p.vx = 0;
  const wasAir = !p.onGround;
  p.y += p.vy; p.onGround = false;
  const hit = collideY(p);
  if (hit) onBump(hit.tx, hit.ty);
  if (p.onGround) {
    p.glide = GLIDE_T; p.combo = 0;
    if (wasAir) {
      p.squash = 1; dust(p.x + p.w / 2, p.y + p.h);
      if (event && event.type === 'bounce') { p.vy = -15; p.onGround = false; p.autoHold = true; p.coyote = 0; p.squash = -1; sfx.boing(); }
    }
  }
  p.squash *= 0.8; shake *= 0.85;
  if (p.inv > 0) p.inv--;

  // fell
  if (p.y > ROWS * T + 60) {
    const inPit = activeCh && activeCh.type === 'bridge' && !activeCh.solved;
    if (inPit) { floater(S().fellHint, lastCP.x * T + 40, GY * T - 120, '#fff'); speak(S().fellHint); }
    else { hearts--; sfx.hurt(); }
    respawn(false);
  }

  // checkpoints
  for (const cp of lv.checkpoints) if (!cp.on && p.x > cp.x * T) { cp.on = true; lastCP = cp; sfx.flag(); burst((cp.x + 0.5) * T, GY * T - 70, 12, ['#66bb6a', '#ffeb3b'], 3, 5); }

  // carrots
  const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
  for (const c of lv.carrots) if (!c.got && Math.abs(c.x - pcx) < 28 && Math.abs(c.y - pcy) < 38) {
    c.got = true; run.carrots++; sfx.carrot(); burst(c.x, c.y, 6, ['#ff9800', '#ffb74d', '#7cb342'], 2, 4);
  }
  for (const c of lv.clovers) if (!c.got && !c.inCrate && Math.abs(c.x - pcx) < 30 && Math.abs(c.y - pcy) < 44) gotClover(c, c.x, c.y);

  // bounce mushrooms: touch = boing
  for (const m of lv.shrooms) {
    if (m.t > 0) m.t--;
    if (p.vy >= 0 && Math.abs(m.x - pcx) < 32 && p.y + p.h > m.y - 34 && p.y + p.h <= m.y + 1) {
      p.vy = -18; p.onGround = false; p.autoHold = true; p.coyote = 0; p.squash = -1; m.t = 14; sfx.boing(); dust(m.x, m.y - 30);
    }
  }
  // dandelion fluffs: land on one to bounce; it regrows a moment later
  for (const f of lv.fluffs) {
    if (f.pop > 0) { f.pop--; continue; }
    const fy = f.y0 + Math.sin(time * 0.05 + f.ph) * 8, feet = p.y + p.h;
    if (p.vy > 0 && Math.abs(f.x - pcx) < 36 && feet > fy - 20 && feet < fy + 16) {
      p.vy = -14; p.autoHold = true; p.glide = GLIDE_T; p.squash = -1; f.pop = 150; sfx.boing();
      burst(f.x, fy, 12, ['#ffffff', '#fff9c4'], 3, 4);
    }
  }
  // rainbow bell
  if (lv.bell) {
    if (lv.bell.swing > 0) lv.bell.swing--;
    if (!lv.bell.rung && Math.abs(lv.bell.x - pcx) < 36 && Math.abs(lv.bell.y - pcy) < 54) startEvent(lv.bell);
  }
  if (event) updateEvent(pcx, pcy);

  // enemies
  for (const en of lv.enemies) {
    if (en.dead) { en.deadT++; continue; }
    if (Math.abs(en.x - p.x) > VW) continue;
    en.vy = Math.min(en.vy + 0.85, 13);
    en.x += en.vx; if (collideX(en)) en.vx = -en.vx;
    en.y += en.vy; en.onGround = false; collideY(en);
    if (en.onGround) {
      const fx = en.vx > 0 ? en.x + en.w + 2 : en.x - 2;
      if (!solid(Math.floor(fx / T), Math.floor((en.y + en.h + 2) / T))) en.vx = -en.vx;
    }
    if (en.y > ROWS * T + 60) en.dead = true;
    if (overlap(p, en)) {
      if (p.vy > 0 && p.y + p.h - en.y < 24) {
        en.dead = true; p.vy = held ? -11 : -8; sfx.stomp();
        burst(en.x + en.w / 2, en.y + en.h / 2, 14, ['#8d6e63', '#a1887f', '#ffeb3b'], 4, 6);
        p.combo++; p.glide = GLIDE_T; shake = 3;
        const gain = Math.min(p.combo, 5); run.carrots += gain; floater('+' + gain + ' 🥕', en.x + 19, en.y - 10, '#ffb74d');
        if (p.combo > 1) tone(520 + p.combo * 90, 0.12, 'triangle', 0.07, null, 0.05);
      } else hurt(en.x + en.w / 2);
    }
  }

  // challenges
  activeCh = null;
  for (const ch of lv.challenges) {
    if (!ch.q && ch.x0 * T < cam.x + VW + 60) ch.q = makeQuestion(resolveKind(ch.kind), progress.diff);
    if (pcx >= ch.x0 * T && pcx <= (ch.x1 + 1) * T) {
      activeCh = ch;
      if (!ch.announced && ch.q) { ch.announced = true; speak(ch.q.say); }
    }
    if (ch.solved) ch.solvedT++;
    if (ch.bridgeQ && ch.bridgeQ.length && time % 4 === 0) {
      const [bx, by] = ch.bridgeQ.shift(); lv.grid[by][bx] = 'B';
      burst((bx + 0.5) * T, by * T, 4, ['#a1887f', '#ffe082'], 2, 5); tone(600 + (7 - ch.bridgeQ.length) * 60, 0.06, 'square', 0.03);
    }
  }
  for (const [k, v] of lv.bumps) { if (v <= 1) lv.bumps.delete(k); else lv.bumps.set(k, v - 1); }

  // goal
  if (lv.goal && pcx > lv.goal.x * T + T * 0.5) finishLevel();

  // camera
  const target = p.x + p.w / 2 - VW * 0.4;
  cam.x += (target - cam.x) * 0.15;
  cam.x = clamp(cam.x, 0, lv.W * T - VW);

  for (const pt of particles) { pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.2; pt.life--; }
  particles = particles.filter(pt => pt.life > 0);
  for (const f of floaters) { f.y -= 0.6; f.life--; }
  floaters = floaters.filter(f => f.life > 0);
}

// ====================== drawing ======================
function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function ell(x, y, rx, ry, fill, stroke, lw = 2.5) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function poly(cx, cy, r, n, rot) {
  for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath();
}
function drawShape(s, cx, cy, r, color) {
  ctx.save(); ctx.beginPath();
  switch (s) {
    case 'circle': ctx.arc(cx, cy, r, 0, Math.PI * 2); break;
    case 'triangle': poly(cx, cy + r * 0.18, r * 1.12, 3, -Math.PI / 2); break;
    case 'square': ctx.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7); break;
    case 'rectangle': ctx.rect(cx - r * 1.1, cy - r * 0.6, r * 2.2, r * 1.2); break;
    case 'pentagon': poly(cx, cy + r * 0.06, r, 5, -Math.PI / 2); break;
    case 'hexagon': poly(cx, cy, r, 6, 0); break;
    case 'diamond': ctx.moveTo(cx, cy - r * 1.05); ctx.lineTo(cx + r * 0.72, cy); ctx.lineTo(cx, cy + r * 1.05); ctx.lineTo(cx - r * 0.72, cy); ctx.closePath(); break;
    case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.47 : r * 1.08; const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); break;
    case 'heart':
      ctx.moveTo(cx, cy + r * 0.9);
      ctx.bezierCurveTo(cx - r * 1.5, cy - r * 0.1, cx - r * 0.6, cy - r * 1.2, cx, cy - r * 0.35);
      ctx.bezierCurveTo(cx + r * 0.6, cy - r * 1.2, cx + r * 1.5, cy - r * 0.1, cx, cy + r * 0.9); break;
  }
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.12); ctx.strokeStyle = 'rgba(40,30,30,.55)'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}
function tokenWidth(t, size) {
  if (t.t === 'n' || t.t === 'txt') { ctx.font = `800 ${size}px ${FONT}`; return ctx.measureText(String(t.v)).width; }
  if (t.t === 'op') return t.v === ',' ? size * 0.35 : size * 0.8;
  return size * 1.05;
}
function drawToken(t, cx, cy, size, maxW = 1e9, color = '#3e2723') {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (t.t === 'n' || t.t === 'txt') {
    let fs = size; ctx.font = `800 ${fs}px ${FONT}`;
    const w = ctx.measureText(String(t.v)).width; if (w > maxW) { fs = fs * maxW / w; ctx.font = `800 ${fs}px ${FONT}`; }
    ctx.fillStyle = t.t === 'txt' ? '#6a1b9a' : color; ctx.fillText(String(t.v), cx, cy + fs * 0.05);
  } else if (t.t === 'op') {
    ctx.font = `800 ${size}px ${FONT}`; ctx.fillStyle = '#7e57c2'; ctx.fillText(t.v, cx, cy + size * 0.05);
  } else if (t.t === 'blank') {
    const s = size * 0.95;
    ctx.save(); ctx.setLineDash([6, 5]); ctx.lineWidth = 3; ctx.strokeStyle = '#ff7043'; rr(cx - s / 2, cy - s / 2, s, s, 10); ctx.fillStyle = '#fff3e0'; ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.font = `800 ${size * 0.7}px ${FONT}`; ctx.fillStyle = '#ff7043'; ctx.fillText('?', cx, cy + 2);
  } else if (t.t === 'sh') drawShape(t.s, cx, cy, size * 0.42, t.c);
}

function drawHills(color, base, amp, freq, par, camX) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, VH);
  for (let x = 0; x <= VW + 16; x += 16) {
    const wx = x + camX * par;
    ctx.lineTo(x, base + Math.sin(wx * freq) * amp + Math.sin(wx * freq * 2.3 + 1) * amp * 0.4);
  }
  ctx.lineTo(VW, VH); ctx.closePath(); ctx.fill();
}
function drawBackground(th, camX) {
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ell(860 - camX * 0.02 % 40, 90, 46, 46, th.sun);
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 - camX * 0.12 - time * 0.15) % (VW + 300) + VW + 300) % (VW + 300) - 150, cy = 60 + (i * 53) % 120;
    ell(cx, cy, 46, 18, '#ffffff'); ell(cx + 26, cy - 10, 30, 18, '#ffffff'); ell(cx - 24, cy - 6, 26, 14, '#ffffff');
  }
  ctx.globalAlpha = 1;
  drawHills(th.hills[0], 330, 40, 0.006, 0.2, camX);
  drawHills(th.hills[1], 400, 30, 0.011, 0.45, camX);
}

function drawTile(c, tx, ty, th) {
  const x = tx * T, y = ty * T;
  if (c === '#') {
    const top = ty === 0 || lv.grid[ty - 1][tx] !== '#';
    ctx.fillStyle = th.ground; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = th.dirt;
    const h = (tx * 7 + ty * 13) % 5;
    ctx.fillRect(x + 8 + h * 4, y + 22 + h, 6, 5); ctx.fillRect(x + 30 - h * 2, y + 36 - h, 5, 4);
    if (top) {
      ctx.fillStyle = th.grass; ctx.fillRect(x, y, T, 12);
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + 6 + i * 12, y + 12, 6, 0, Math.PI); ctx.fill(); }
    }
  } else if (c === '=') {
    ctx.fillStyle = th.brick; rr(x + 1, y + 1, T - 2, T - 2, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 2, y + T / 2); ctx.lineTo(x + T - 2, y + T / 2); ctx.moveTo(x + T / 2, y + 2); ctx.lineTo(x + T / 2, y + T / 2);
    ctx.moveTo(x + T / 4, y + T / 2); ctx.lineTo(x + T / 4, y + T - 2); ctx.moveTo(x + 3 * T / 4, y + T / 2); ctx.lineTo(x + 3 * T / 4, y + T - 2); ctx.stroke();
  } else if (c === 'G') {
    ctx.fillStyle = '#8d6e63'; ctx.fillRect(x + 4, y, T - 8, T);
    ctx.fillStyle = '#a1887f'; ctx.fillRect(x + 8, y, 10, T); ctx.fillRect(x + 26, y, 10, T);
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3; ctx.strokeRect(x + 4, y, T - 8, T);
    ctx.fillStyle = '#66bb6a'; ell(x + 8, y + 14 + (ty % 3) * 8, 7, 4, '#66bb6a'); ell(x + 38, y + 30 - (ty % 2) * 10, 7, 4, '#81c784');
    if (ty === GY - 3) {
      ell(x + T / 2, y + T / 2, 17, 17, '#ffca28', '#5d4037', 3);
      ctx.fillStyle = '#5d4037'; ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x + T / 2, y + T / 2 + 1);
    }
  } else if (c === 'A') {
    const info = lv.blocks.get(tx + ',' + ty); const ch = info.ch;
    const b = lv.bumps.get(tx + ',' + ty) || 0; const off = -Math.sin(b / 10 * Math.PI) * 10;
    let bg = '#fff8e1', bd = '#f0a020';
    if (info.state === 'wrong') { bg = '#d6d6d6'; bd = '#9e9e9e'; }
    else if (info.state === 'right') { bg = '#ffe066'; bd = '#e6a800'; }
    else if (ch.solved) { bg = '#eeeeee'; bd = '#bdbdbd'; }
    if (info.state === 'right') { ctx.save(); ctx.shadowColor = '#fff176'; ctx.shadowBlur = 20 + Math.sin(time * 0.15) * 8; }
    rr(x + 2, y + 2 + off, T - 4, T - 4, 9); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = bd; ctx.stroke();
    if (info.state === 'right') ctx.restore();
    if (ch.q) {
      ctx.globalAlpha = info.state === 'wrong' ? 0.45 : 1;
      const at = ch.q.answers[info.i];
      drawToken(at, x + T / 2, y + T / 2 + off, at.t === 'sh' ? 40 : 28, T - 10);
      ctx.globalAlpha = 1;
    }
    if (info.state === 'wrong') { ctx.strokeStyle = 'rgba(198,40,40,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 10, y + 10 + off); ctx.lineTo(x + T - 10, y + T - 10 + off); ctx.moveTo(x + T - 10, y + 10 + off); ctx.lineTo(x + 10, y + T - 10 + off); ctx.stroke(); }
  } else if (c === 'C') {
    const cr = lv.crates.get(tx + ',' + ty);
    const b = lv.bumps.get(tx + ',' + ty) || 0, off = -Math.sin(b / 10 * Math.PI) * 10;
    rr(x + 2, y + 2 + off, T - 4, T - 4, 7); ctx.fillStyle = cr.used ? '#cdbfb4' : '#e2b574'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = cr.used ? '#9e8f84' : '#8d5a2b'; ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 5, y + 14 + off); ctx.lineTo(x + T - 5, y + 14 + off); ctx.moveTo(x + 5, y + T - 14 + off); ctx.lineTo(x + T - 5, y + T - 14 + off); ctx.stroke();
    if (!cr.used) { ctx.save(); ctx.translate(x + T / 2, y + T / 2 + 2 + off); ctx.scale(0.62, 0.62); ctx.translate(0, -Math.sin(time * 0.08 + x + T / 2) * 3); drawCarrot(0, 0); ctx.restore(); }
  } else if (c === 'B') {
    ctx.fillStyle = '#a1887f'; ctx.fillRect(x, y + 4, T, 16);
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 4, T - 2, 16);
    ctx.beginPath(); ctx.moveTo(x + T / 2, y + 4); ctx.lineTo(x + T / 2, y + 20); ctx.stroke();
    ctx.strokeStyle = '#d7ccc8'; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.quadraticCurveTo(x + T / 2, y - 6, x + T, y - 14); ctx.stroke();
  } else if (c === 'b') {
    ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 4, T - 4, 16); ctx.restore();
  }
}

function drawBunny(x, y, facing, opts = {}) {
  const sq = opts.squash || 0, runAmt = opts.run || 0, t = opts.t || time;
  ctx.save(); ctx.translate(x, y);
  ctx.scale(facing * (1 + sq * 0.18), 1 - sq * 0.18);
  const bob = Math.sin(t * 0.45) * runAmt * 2;
  const ink = '#5d4037';
  // ears
  const ew = Math.sin(t * 0.1) * 0.08 + (opts.air ? -0.25 : 0), flap = Math.sin(t * 1.4) * 0.45;
  ctx.save(); ctx.translate(-1, -57 + bob); ctx.rotate(opts.glide ? -1.35 + flap : -0.3 + ew); ell(0, -12, 6, 15, '#ffffff', ink); ell(0, -12, 2.6, 10, '#f8bbd0'); ctx.restore();
  ctx.save(); ctx.translate(9, -58 + bob); ctx.rotate(opts.glide ? 1.35 - flap : 0.12 + ew); ell(0, -12, 6, 15, '#ffffff', ink); ell(0, -12, 2.6, 10, '#f8bbd0'); ctx.restore();
  // feet
  const step = Math.sin(t * 0.45) * runAmt * 4;
  ell(-7 - step, -4, 9, 5, '#ffe0d0', ink, 2); ell(9 + step, -4, 9, 5, '#ffe0d0', ink, 2);
  // tail + body
  ell(-16, -20 + bob, 6.5, 6.5, '#ffffff', ink, 2);
  ell(0, -21 + bob, 15.5, 18, '#ffffff', ink);
  ell(2, -17 + bob, 8, 9, '#fff3e0');
  // scarf
  ctx.fillStyle = '#26c6da'; rr(-11, -38 + bob, 26, 7, 3); ctx.fill();
  ctx.save(); ctx.translate(-10, -34 + bob); ctx.rotate(0.6 + Math.sin(t * 0.3) * runAmt * 0.3); ctx.fillRect(-10, -2, 12, 5); ctx.restore();
  // head
  ell(4, -46 + bob, 15, 13.5, '#ffffff', ink);
  ell(11, -47 + bob, 2.6, 3.2, '#3e2723');
  ell(11.8, -48.2 + bob, 0.9, 0.9, '#ffffff');
  ell(14, -40 + bob, 4, 2.4, '#f8bbd0');
  ell(18.5, -43 + bob, 1.8, 1.4, '#ec407a');
  ctx.restore();
}

function drawEnemy(en) {
  ctx.save(); ctx.translate(en.x + en.w / 2, en.y + en.h);
  if (en.dead) {
    ctx.globalAlpha = Math.max(0, 1 - en.deadT / 40); ell(0, -5, 22, 6, '#8d6e63', '#4e342e'); ctx.restore(); return;
  }
  const wob = Math.sin(time * 0.25 + en.x) * 2, dir = Math.sign(en.vx) || 1;
  ell(-9, -2, 6, 3.5, '#4e342e'); ell(9, -2, 6, 3.5, '#4e342e');
  ell(0, -15, 20 + wob * 0.5, 15 - wob * 0.5, '#8d6e63', '#4e342e');
  ell(-6, -27, 4, 3, '#a1887f');
  ell(-7, -17, 5, 6, '#ffffff'); ell(7, -17, 5, 6, '#ffffff');
  ell(-7 + dir * 2, -16, 2.2, 2.8, '#212121'); ell(7 + dir * 2, -16, 2.2, 2.8, '#212121');
  ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 2.5; ctx.beginPath();
  ctx.moveTo(-12, -26); ctx.lineTo(-3, -22); ctx.moveTo(12, -26); ctx.lineTo(3, -22); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -6, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  ctx.restore();
}
function drawCarrot(cx, cy) {
  ctx.save(); ctx.translate(cx, cy + Math.sin(time * 0.08 + cx) * 3);
  ell(-4, -12, 3, 7, '#7cb342'); ell(4, -12, 3, 7, '#7cb342'); ell(0, -14, 3, 8, '#8bc34a');
  ctx.beginPath(); ctx.moveTo(-8, -7); ctx.lineTo(8, -7); ctx.lineTo(0, 14); ctx.closePath();
  ctx.fillStyle = '#ff9800'; ctx.fill(); ctx.strokeStyle = '#e65100'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(1, -2); ctx.moveTo(-1, 4); ctx.lineTo(3, 4); ctx.stroke();
  ctx.restore();
}
function drawClover(x, y, r, alpha = 1, still = false) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y + (still ? 0 : Math.sin(time * 0.07 + x) * 3)); if (!still) ctx.rotate(Math.sin(time * 0.04 + x) * 0.15);
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = Math.max(2, r * 0.2); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, r * 0.2); ctx.quadraticCurveTo(r * 0.1, r * 0.9, r * 0.55, r * 1.25); ctx.stroke();
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; ell(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.46, r * 0.46, '#66bb6a', '#2e7d32', Math.max(1.5, r * 0.13)); }
  ell(0, 0, r * 0.2, r * 0.2, '#c8e6c9');
  ctx.restore();
}
function drawShroom(m) {
  const sq = m.t > 0 ? Math.sin(m.t / 14 * Math.PI) * 0.35 : 0;
  ctx.save(); ctx.translate(m.x, m.y); ctx.scale(1 + sq * 0.5, 1 - sq);
  rr(-10, -22, 20, 22, 5); ctx.fillStyle = '#fff3e0'; ctx.fill(); ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -18, 28, 21, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#26c6da'; ctx.fill(); ctx.strokeStyle = '#00838f'; ctx.stroke();
  ell(-13, -26, 4, 4, '#fff59d'); ell(3, -32, 5, 5, '#fff59d'); ell(16, -24, 3.5, 3.5, '#fff59d');
  ctx.restore();
  const a = (time % 50) / 50; // little "up" chevrons
  ctx.save(); ctx.globalAlpha = 1 - a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(m.x - 9, m.y - 52 - a * 26); ctx.lineTo(m.x, m.y - 61 - a * 26); ctx.lineTo(m.x + 9, m.y - 52 - a * 26); ctx.stroke(); ctx.restore();
}
function drawFluff(f) {
  let sc = 1; if (f.pop > 0) { if (f.pop > 30) return; sc = 1 - f.pop / 30; }
  ctx.save(); ctx.translate(f.x, f.y0 + Math.sin(time * 0.05 + f.ph) * 8); ctx.scale(sc, sc);
  ctx.strokeStyle = '#bfae7a'; ctx.lineWidth = 1.5;
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6 + time * 0.01, x = Math.cos(a) * 22, y = Math.sin(a) * 22;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke(); ell(x, y, 4, 4, '#ffffff', '#bfae7a', 1.5);
  }
  ell(0, 0, 11, 11, '#fff9c4', '#c0a23a', 2);
  ell(-3.5, -1.5, 1.5, 2, '#5d4037'); ell(3.5, -1.5, 1.5, 2, '#5d4037');
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 1.5, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
}
function drawBell(b) {
  const gx = b.x - 32, top = b.y - 52;
  ctx.fillStyle = '#8d6e63'; ctx.fillRect(gx - 3, top, 7, GY * T - top); ctx.fillRect(gx - 3, top, 38, 7);
  ctx.save(); ctx.translate(b.x, top + 6);
  ctx.rotate(b.rung ? Math.sin(time * 0.5) * b.swing * 0.008 : Math.sin(time * 0.06) * 0.12);
  ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.bezierCurveTo(-17, 16, -14, 40, -23, 49); ctx.lineTo(23, 49); ctx.bezierCurveTo(14, 40, 17, 16, 6, 12); ctx.closePath();
  ctx.save(); ctx.clip();
  RAINBOW.forEach((c, i) => { ctx.fillStyle = b.rung ? (i % 2 ? '#cfd8dc' : '#eceff1') : c; ctx.fillRect(-25, 12 + i * 6.2, 50, 7); });
  ctx.restore();
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 2.5; ctx.stroke();
  ell(0, 53, 5, 5, b.rung ? '#b0bec5' : '#ffd54f', '#5d4037', 2);
  ctx.restore();
  if (!b.rung) for (let k = 0; k < 3; k++) { // twinkles so nobody walks past it
    const a = time * 0.05 + k * 2.1, r = 40 + Math.sin(time * 0.1 + k) * 6;
    drawShape('star', b.x + Math.cos(a) * r, b.y - 14 + Math.sin(a) * r * 0.7, 5, '#fff59d');
  }
}
function drawEventItems() {
  for (const it of event.items) {
    if (it.got || it.popped) continue;
    if (it.k === 'c') { drawCarrot(it.x, it.y); continue; }
    const by = it.y + Math.sin(time * 0.05 + it.i) * 6, wob = it.wob > 0 ? Math.sin(it.wob * 0.8) * 4 : 0;
    if (it.i === event.next && event.idle > 200) { const r = 31 + Math.sin(time * 0.2) * 3; ell(it.x, by, r, r, null, '#ffeb3b', 5); }
    ell(it.x + wob, by, 25, 25, 'rgba(225,245,254,.85)', '#29b6f6', 3);
    ell(it.x + wob - 9, by - 11, 6, 4, 'rgba(255,255,255,.95)');
    ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#01579b'; ctx.fillText(String(it.v), it.x + wob, by + 2);
  }
}
function drawRainbow(a) {
  ctx.save(); ctx.globalAlpha = 0.5 * a; ctx.lineWidth = 17;
  RAINBOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(VW / 2, VH + 60, 520 - i * 16, Math.PI, 0); ctx.stroke(); });
  ctx.restore();
}
function drawEventUI() {
  const ev = event, s = S(), a = clamp(Math.min(ev.t / 20, (ev.dur - ev.t) / 20), 0, 1);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const bw = 320, bx = VW / 2 - bw / 2, by = 58; // time left
  rr(bx - 3, by - 3, bw + 6, 18, 9); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
  const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); RAINBOW.forEach((c, i) => g.addColorStop(i / 5, c));
  rr(bx, by, Math.max(12, bw * (1 - ev.t / ev.dur)), 12, 6); ctx.fillStyle = g; ctx.fill();
  if (ev.type === 'bubbles') { // the counting sequence so far
    const txt = ev.seq.map((v, i) => i < ev.next ? v : '?').join('   ');
    ctx.font = `800 26px ${FONT}`; const w = ctx.measureText(txt).width;
    rr(VW / 2 - w / 2 - 20, 84, w + 40, 44, 16); ctx.fillStyle = 'rgba(255,253,247,.94)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#29b6f6'; ctx.stroke();
    ctx.fillStyle = '#01579b'; ctx.fillText(txt, VW / 2, 107);
  }
  if (ev.t < 130) { // title card
    const k = Math.min(1, ev.t / 10) * (1 + Math.max(0, 1 - ev.t / 10) * 0.3), y = ev.type === 'bubbles' ? 178 : 150;
    ctx.globalAlpha = a * clamp((130 - ev.t) / 20, 0, 1);
    ctx.font = `800 ${Math.round(58 * k)}px ${FONT}`;
    const tg = ctx.createLinearGradient(VW / 2 - 200, 0, VW / 2 + 200, 0); RAINBOW.forEach((c, i) => tg.addColorStop(i / 5, c));
    ctx.lineWidth = 12; ctx.strokeStyle = '#ffffff'; ctx.strokeText(s.eventNames[ev.type], VW / 2, y);
    ctx.lineWidth = 4; ctx.strokeStyle = '#5d4037'; ctx.strokeText(s.eventNames[ev.type], VW / 2, y);
    ctx.fillStyle = tg; ctx.fillText(s.eventNames[ev.type], VW / 2, y);
    ctx.font = `800 24px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.strokeText(s.eventTips[ev.type], VW / 2, y + 52);
    ctx.fillStyle = '#5d4037'; ctx.fillText(s.eventTips[ev.type], VW / 2, y + 52);
  }
  ctx.restore();
}
function drawCheckpoint(cp) {
  const x = (cp.x + 0.5) * T, y = GY * T;
  ctx.fillStyle = '#8d6e63'; ctx.fillRect(x - 2, y - 74, 5, 74);
  ctx.beginPath(); ctx.moveTo(x + 3, y - 74); ctx.lineTo(x + 34, y - 64 + Math.sin(time * 0.1) * 3); ctx.lineTo(x + 3, y - 54); ctx.closePath();
  ctx.fillStyle = cp.on ? '#ff7043' : '#eeeeee'; ctx.fill(); ctx.strokeStyle = '#4e342e'; ctx.lineWidth = 2; ctx.stroke();
}
function drawGoal() {
  const x = (lv.goal.x + 0.5) * T, y = GY * T;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, 110, 120, 0, Math.PI, 0); ctx.fillStyle = '#81c784'; ctx.fill(); ctx.strokeStyle = '#33691e'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y, 34, 56, 0, Math.PI, 0); ctx.fillStyle = '#8d6e63'; ctx.fill(); ctx.strokeStyle = '#4e342e'; ctx.stroke();
  ell(x + 18, y - 26, 4, 4, '#ffca28');
  ell(x - 62, y - 64, 16, 16, '#fff9c4', '#33691e', 3); ell(x + 64, y - 60, 16, 16, '#fff9c4', '#33691e', 3);
  ctx.fillStyle = '#6d4c41'; ctx.fillRect(x + 70, y - 150, 6, 50);
  rr(x + 40, y - 172, 70, 32, 8); ctx.fillStyle = '#fff3e0'; ctx.fill(); ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  drawCarrot(x + 75, y - 157);
}

// Number line: stops are spaced by value, but every jump gets at least minW px so small jumps stay readable.
function drawNumberLine(line, x0, x1, y, t) {
  const pts = line.pts, lo = Math.min(...pts), hi = Math.max(...pts);
  const order = pts.slice().sort((p, q) => p - q);
  const L = x1 - x0 - 80, span = Math.max(1, hi - lo), minW = 90;
  const unit = Math.min(L / span, 46); // cap px per unit so "+1" is a small hop, not the whole line
  const gaps = order.slice(1).map((v, i) => Math.max(minW, unit * (v - order[i])));
  const sum = gaps.reduce((a, g) => a + g, 0), k = Math.min(1, L / sum);
  const xs = [x0 + 40 + (L - sum * k) / 2]; gaps.forEach(g => xs.push(xs[xs.length - 1] + g * k));
  const pu = unit * k; // px per unit outside the stops
  const X = v => { // piecewise-linear value -> x, extrapolated beyond the ends
    if (v < lo) return xs[0] - (lo - v) * pu;
    if (v > hi) return xs[xs.length - 1] + (v - hi) * pu;
    for (let i = 0; i < order.length - 1; i++) if (v <= order[i + 1]) {
      const d = order[i + 1] - order[i]; return d ? xs[i] + (xs[i + 1] - xs[i]) * (v - order[i]) / d : xs[i];
    }
    return xs[xs.length - 1];
  };
  ctx.save();
  ctx.lineCap = 'round'; ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0 + 10, y); ctx.lineTo(x1 - 10, y); ctx.stroke();
  ctx.fillStyle = '#8d6e63'; ctx.beginPath(); ctx.moveTo(x1 - 4, y); ctx.lineTo(x1 - 16, y - 7); ctx.lineTo(x1 - 16, y + 7); ctx.closePath(); ctx.fill();
  // minor ticks: every 1 for short spans, every 10 otherwise
  const stepT = span <= 20 ? 1 : 10;
  ctx.lineWidth = 2; ctx.strokeStyle = '#bcaaa4';
  const vMin = Math.max(0, lo - (xs[0] - x0 - 14) / pu), vMax = hi + (x1 - 22 - xs[xs.length - 1]) / pu;
  for (let v = Math.ceil(vMin / stepT) * stepT; v <= vMax; v += stepT) { const x = X(v); ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke(); }
  // stops
  const last = pts.length - 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  pts.forEach((v, i) => {
    const x = X(v), unknown = i === last && !line.jumpUnknown;
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.stroke();
    ctx.font = `800 18px ${FONT}`;
    if (unknown) { ell(x, y + 22, 14, 12, '#fff3e0', '#ff7043', 2.5); ctx.fillStyle = '#ff7043'; ctx.fillText('?', x, y + 23); }
    else { ctx.fillStyle = i === 0 ? '#3e2723' : '#6d4c41'; ctx.fillText(String(v), x, y + 22); }
  });
  // hops, drawn one after another
  const HOP = 26;
  for (let i = 0; i < last; i++) {
    const p = clamp((t - i * HOP) / HOP, 0, 1); if (p <= 0) break;
    const xa = X(pts[i]), xb = X(pts[i + 1]), h = Math.min(30, 14 + Math.abs(xb - xa) * 0.12);
    const col = pts[i + 1] > pts[i] ? '#43a047' : '#e53935';
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
    for (let j = 0; j <= 20 * p; j++) { const u = j / 20, x = xa + (xb - xa) * u, yy = y - 10 - 4 * h * u * (1 - u); j ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
    ctx.stroke();
    if (p >= 1) {
      const dir = Math.sign(xb - xa) || 1;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(xb, y - 10); ctx.lineTo(xb - dir * 9, y - 18); ctx.lineTo(xb - dir * 2, y - 20); ctx.closePath(); ctx.fill();
      ctx.font = `800 17px ${FONT}`; ctx.fillText(line.labels[i], (xa + xb) / 2, y - 18 - h);
    }
  }
  ctx.restore();
}

function drawPanel() {
  const ch = activeCh;
  if (!ch || !ch.q || (ch.solved && ch.solvedT > 110)) return;
  const q = ch.q, s = S();
  const hasHint = ch.showHint && !ch.solved;
  const hasLine = hasHint && q.hint.line;
  const pw = 780, px = (VW - pw) / 2, py = hasLine ? 52 : 58, ph = hasLine ? 224 : hasHint ? 176 : 132;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowOffsetY = 6;
  rr(px, py, pw, ph, 20); ctx.fillStyle = 'rgba(255,253,247,.96)'; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.lineWidth = 4; ctx.strokeStyle = ch.solved ? '#66bb6a' : '#ffb74d'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `800 22px ${FONT}`; ctx.fillStyle = ch.solved ? '#2e7d32' : '#5d4037';
  ctx.fillText(ch.solved ? '✔ ' + q.prompt : q.prompt, px + 22, py + 26);
  if (!ch.solved) { ctx.textAlign = 'right'; ctx.font = `700 15px ${FONT}`; ctx.fillStyle = '#a1887f'; ctx.fillText(s.bump, px + pw - 20, py + 26); }
  // tokens
  let size = q.big ? 64 : hasLine ? 40 : 46; const gap = 12;
  const toks = q.tokens.map(t => (t.t === 'blank' && ch.solved) ? Object.assign({}, q.answers[q.correct], { solvedAns: true }) : t);
  let total = toks.reduce((a, t) => a + tokenWidth(t, size) + gap, -gap);
  if (total > pw - 40) { size *= (pw - 40) / total; total = pw - 40; }
  let cx = VW / 2 - total / 2;
  const cy = py + (hasLine ? 72 : 80);
  for (const t of toks) {
    const w = tokenWidth(t, size);
    if (t.solvedAns) { ell(cx + w / 2, cy, w / 2 + 10, size * 0.55, '#c8e6c9', '#43a047', 3); }
    drawToken(t, cx + w / 2, cy, size, 1e9, t.solvedAns ? '#1b5e20' : '#3e2723');
    cx += w + gap;
  }
  if (hasHint) {
    ctx.font = `700 19px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#6a1b9a';
    const label = '💡 ' + q.hint.text;
    const lw = ctx.measureText(label).width;
    const hts = q.hint.tokens || [];
    const htw = hts.length * 36;
    let hx = VW / 2 - (lw + htw + 10) / 2;
    const hy = py + (hasLine ? 120 : 140);
    ctx.fillText(label, hx, hy);
    hx += lw + 24;
    for (const t of hts) { drawToken(t, hx, hy, 34); hx += 36; }
    if (hasLine) drawNumberLine(q.hint.line, px + 60, px + pw - 60, py + 186, time - (ch.hintT || 0));
  }
  ctx.restore();
}

function drawHeart(x, y, r, full) {
  ctx.save(); ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.6, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
  ctx.fillStyle = full ? '#ef5350' : 'rgba(255,255,255,.5)'; ctx.fill(); ctx.strokeStyle = '#7f0000'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}
function drawHUD() {
  ctx.save();
  rr(10, 8, 250 + lv.clovers.length * 28, 42, 14); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
  lv.clovers.forEach((c, i) => drawClover(262 + i * 28, 27, 10, c.got ? 1 : c.old ? 0.55 : 0.22, true));
  for (let i = 0; i < 3; i++) drawHeart(34 + i * 34, 30, 12, i < hearts);
  drawCarrot(150, 30);
  ctx.font = `800 24px ${FONT}`; ctx.fillStyle = '#5d4037'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('× ' + run.carrots, 166, 31);
  const name = `${lv.li + 1}. ${S().levelNames[lv.li]}`;
  ctx.font = `800 20px ${FONT}`; const w = ctx.measureText(name).width;
  rr(VW / 2 - w / 2 - 16, 10, w + 32, 36, 14); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
  ctx.fillStyle = '#5d4037'; ctx.textAlign = 'center'; ctx.fillText(name, VW / 2, 29);
  ctx.restore();
}

function render() {
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  const th = THEMES[lv ? lv.theme : 0];
  if (!lv || state === 'menu') {
    const camX = time * 1.6;
    drawBackground(th, camX);
    ctx.fillStyle = th.ground; ctx.fillRect(0, GY * T, VW, VH - GY * T);
    ctx.fillStyle = th.grass; ctx.fillRect(0, GY * T, VW, 12);
    const hop = Math.abs(Math.sin(time * 0.06)) * 60;
    drawBunny(200, GY * T - hop, 1, { run: 1, air: hop > 5 });
    for (let i = 0; i < 4; i++) drawCarrot(((i * 260 - camX) % (VW + 200) + VW + 200) % (VW + 200) - 100, GY * T - 90);
    return;
  }
  drawBackground(th, cam.x);
  if (event) drawRainbow(clamp(Math.min(event.t / 30, (event.dur - event.t) / 30), 0, 1));
  const near = x => x > cam.x - 2 * T && x < cam.x + VW + 2 * T;
  ctx.save(); ctx.translate(-Math.round(cam.x) + (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  const c0 = Math.max(0, Math.floor(cam.x / T) - 1), c1 = Math.min(lv.W - 1, Math.ceil((cam.x + VW) / T) + 1);
  if (lv.goal && (lv.goal.x + 4) >= c0 && (lv.goal.x - 4) <= c1) drawGoal();
  for (const cp of lv.checkpoints) if (cp.x >= c0 && cp.x <= c1 && cp !== lv.checkpoints[0]) drawCheckpoint(cp);
  for (let ty = 0; ty < ROWS; ty++) for (let tx = c0; tx <= c1; tx++) { const c = lv.grid[ty][tx]; if (c !== '.') drawTile(c, tx, ty, th); }
  for (const c of lv.carrots) if (!c.got && c.x > cam.x - T && c.x < cam.x + VW + T) drawCarrot(c.x, c.y);
  for (const m of lv.shrooms) if (near(m.x)) drawShroom(m);
  for (const f of lv.fluffs) if (near(f.x)) drawFluff(f);
  if (lv.bell && near(lv.bell.x)) drawBell(lv.bell);
  for (const c of lv.clovers) if (!c.got && !c.inCrate && near(c.x)) drawClover(c.x, c.y, 15, c.old ? 0.45 : 1);
  if (event) drawEventItems();
  for (const en of lv.enemies) if (en.x > cam.x - 2 * T && en.x < cam.x + VW + T && (!en.dead || en.deadT < 40)) drawEnemy(en);
  const p = player;
  if (!(p.inv > 0 && time % 8 < 4)) drawBunny(p.x + p.w / 2, p.y + p.h, p.facing, { squash: p.squash, run: p.onGround ? Math.min(1, Math.abs(p.vx) / 3) : 0, air: !p.onGround, glide: p.gliding });
  for (const pt of particles) { ctx.globalAlpha = Math.min(1, pt.life / 20); ctx.fillStyle = pt.c; ctx.fillRect(pt.x - pt.s / 2, pt.y - pt.s / 2, pt.s, pt.s); }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 25);
    ctx.font = `800 24px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(62,39,35,.8)'; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHUD();
  if (event) drawEventUI();
  drawPanel();
}

// ====================== UI overlays ======================
function showOverlay(html) { overlay.innerHTML = html; overlay.classList.remove('hidden'); }
function hideOverlay() { overlay.classList.add('hidden'); overlay.innerHTML = ''; }
function setHud(on) {
  hud.classList.toggle('hidden', !on);
  touchUI.classList.toggle('hidden', !on || !isTouch);
  hud.querySelector('[data-act=voice]').textContent = '🔊 ' + S().repeatVoice;
  hud.querySelector('[data-act=pause]').textContent = '⏸ ' + S().pause;
}
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const cloverCount = i => [0, 1, 2].filter(k => (progress.clovers[i] || 0) & (1 << k)).length;

function showMenu() {
  state = 'menu'; lv = null; setHud(false);
  const s = S();
  document.title = s.title;
  showOverlay(`<div class="card title-card">
    <h1>${s.title}</h1><p class="sub">${s.subtitle}</p>
    <div><button class="big" data-act="play">▶ ${s.play}</button></div>
    <div><button data-act="levels">🗺 ${s.levels}</button><button data-act="parents">👪 ${s.parents}</button></div>
    <div><button class="ghost" data-act="lang">中文 / English</button></div>
    <p class="small">${s.controls}</p>
    <p class="small"><a href="/">${s.studio}</a> · v${VERSION}</p></div>`);
}
function showLevels() {
  state = 'menu'; lv = null; setHud(false);
  const s = S();
  const unlocked = settings.unlockAll ? LEVELS.length : progress.unlocked;
  const cards = LEVELS.map((L, i) => {
    const lock = i >= unlocked;
    return `<button class="lvl ${lock ? 'locked' : ''}" ${lock ? 'disabled' : `data-act="start" data-li="${i}"`} style="--c:${THEMES[L.theme].sky[0]}">
      <b>${i + 1}</b><span>${s.levelNames[i]}</span><em>${lock ? '🔒 ' + s.locked : s.levelTags[i]}</em><i>${starStr(progress.stars[i] || 0)}</i><small>🍀 ${cloverCount(i)} / 3</small></button>`;
  }).join('');
  showOverlay(`<div class="card"><h2>${s.levels}</h2><div class="lvls">${cards}</div><button class="ghost" data-act="menu">← ${s.back}</button></div>`);
}
function showPause() {
  if (state !== 'play') return;
  state = 'paused'; setHud(false);
  const s = S();
  showOverlay(`<div class="card"><h2>⏸ ${s.paused}</h2>
    <div><button class="big" data-act="resume">▶ ${s.resume}</button></div>
    <div><button data-act="restart">↻ ${s.restart}</button><button data-act="levels">🗺 ${s.map}</button></div></div>`);
}
function resume() { if (state === 'paused') { state = 'play'; hideOverlay(); setHud(true); } }
function showDone(stars, ok, n) {
  const s = S();
  const misses = run.results.filter(r => !r.ok);
  const list = misses.length
    ? `<p><b>${s.mistakes}</b></p><ul class="miss">${misses.map(m => `<li>${m.label} → <b>${m.answer}</b></li>`).join('')}</ul>`
    : `<p class="good">${s.noMistakes}</p>`;
  const mins = Math.floor(session.playSec / 60);
  const tired = settings.sessionMin > 0 && mins >= settings.sessionMin;
  const hasNext = run.li + 1 < LEVELS.length;
  showOverlay(`<div class="card"><h2>🏡 ${s.doneTitle}</h2>
    <div class="stars">${starStr(stars)}</div>
    <p class="stat">🥕 ${s.carrotsGot}: <b>${run.carrots}</b> &nbsp; ✅ ${s.accuracy}: <b>${ok} / ${n}</b> &nbsp; 🍀 ${s.clovers}: <b>${cloverCount(run.li)} / 3</b></p>
    ${list}
    ${tired ? `<p class="rest">😴 ${fmt(s.rest, { m: mins })}</p>` : ''}
    <div>${!tired && hasNext ? `<button class="big" data-act="start" data-li="${run.li + 1}">▶ ${s.next}</button>` : ''}</div>
    <div>${!tired ? `<button data-act="start" data-li="${run.li}">↻ ${s.replay}</button>` : ''}<button data-act="levels">🗺 ${s.map}</button></div></div>`);
}
let gateAns = 0;
function showParentGate() {
  const s = S(), a = R(6, 9), b = R(6, 9); gateAns = a * b;
  if (state === 'play') { state = 'paused'; setHud(false); }
  showOverlay(`<div class="card"><h2>🔒 ${s.gateTitle}</h2><p>${fmt(s.gateAsk, { a, b })}</p>
    <input id="gate-in" type="number" inputmode="numeric" autocomplete="off"><p id="gate-msg" class="small"></p>
    <div><button data-act="gate-ok">${s.ok}</button><button class="ghost" data-act="menu">← ${s.back}</button></div></div>`);
  setTimeout(() => { const el = document.getElementById('gate-in'); if (el) el.focus(); }, 50);
}
function showParents() {
  const s = S();
  const opt = (name, val, cur, label) => `<label class="opt"><input type="radio" name="${name}" value="${val}" ${String(cur) === String(val) ? 'checked' : ''}> ${label}</label>`;
  const chk = (name, cur, label) => `<label class="opt"><input type="checkbox" name="${name}" ${cur ? 'checked' : ''}> ${label}</label>`;
  const topics = [['add', s.tAdd], ['sub', s.tSub], ['pattern', s.tPattern], ['shape', s.tShape]];
  const rows = topics.map(([k, label]) => {
    const st = progress.stats[k] || { n: 0, ok: 0 };
    return `<tr><td>${label}</td><td>${st.n}</td><td>${st.n ? Math.round(st.ok / st.n * 100) + '%' : '—'}</td></tr>`;
  }).join('');
  showOverlay(`<div class="card wide"><h2>👪 ${s.parents}</h2>
    <form id="pform" class="grid">
      <div><b>${s.sLang}</b>${opt('lang', 'zh', settings.lang, '中文')}${opt('lang', 'en', settings.lang, 'English')}</div>
      <div><b>${s.sMax}</b>${[20, 50, 100].map(n => opt('maxNum', n, settings.maxNum, fmt(s.within, { n }))).join('')}</div>
      <div><b>${s.sTopics}</b>${topics.map(([k, l]) => chk('t_' + k, settings.topics[k], l)).join('')}</div>
      <div><b>${s.sSession}</b>${[0, 10, 20, 30].map(m => opt('sessionMin', m, settings.sessionMin, m ? m + ' ' + s.min : s.off)).join('')}</div>
      <div><b>${s.sVoice} / ${s.sSound}</b>${chk('voice', settings.voice, s.sVoice)}${chk('sound', settings.sound, s.sSound)}${chk('music', settings.music, s.sMusic)}${chk('unlockAll', settings.unlockAll, s.sUnlock)}</div>
      <div><b>${s.report}</b><table class="rep"><tr><th>${s.rTopic}</th><th>${s.rTotal}</th><th>${s.rFirst}</th></tr>${rows}</table>
        <p class="small">${s.diff}: ${'●'.repeat(progress.diff)}${'○'.repeat(3 - progress.diff)}</p></div>
    </form>
    <div><button class="big" data-act="save">✔ ${s.save}</button><button class="ghost" data-act="reset">${s.sReset}</button><button class="ghost" data-act="menu">← ${s.back}</button></div></div>`);
}
function saveParents() {
  const f = document.getElementById('pform'); if (!f) return;
  const fd = new FormData(f);
  settings.lang = fd.get('lang') || settings.lang;
  settings.maxNum = +fd.get('maxNum') || 100;
  settings.sessionMin = +fd.get('sessionMin') || 0;
  for (const k of ['add', 'sub', 'pattern', 'shape']) settings.topics[k] = fd.get('t_' + k) === 'on';
  if (!Object.values(settings.topics).some(Boolean)) settings.topics.add = true;
  settings.voice = fd.get('voice') === 'on'; settings.sound = fd.get('sound') === 'on'; settings.music = fd.get('music') === 'on'; settings.unlockAll = fd.get('unlockAll') === 'on';
  saveSettings();
  showMenu();
}

overlay.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  audio();
  const act = b.dataset.act;
  switch (act) {
    case 'play': startLevel(Math.min(LEVELS.length - 1, (settings.unlockAll ? 1 : progress.unlocked) - 1)); break;
    case 'levels': showLevels(); break;
    case 'menu': showMenu(); break;
    case 'parents': showParentGate(); break;
    case 'lang': settings.lang = settings.lang === 'zh' ? 'en' : 'zh'; saveSettings(); showMenu(); break;
    case 'start': startLevel(+b.dataset.li); break;
    case 'resume': resume(); break;
    case 'restart': startLevel(lv.li); break;
    case 'gate-ok': {
      const v = +(document.getElementById('gate-in') || {}).value;
      if (v === gateAns) showParents(); else document.getElementById('gate-msg').textContent = S().wrongGate;
      break;
    }
    case 'save': saveParents(); break;
    case 'reset': progress = defaultProgress(); saveProgress(); showParents(); break;
  }
});
overlay.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'gate-in') { e.preventDefault(); overlay.querySelector('[data-act=gate-ok]').click(); } });
hud.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'voice' && activeCh && activeCh.q) speak(activeCh.q.say + (activeCh.showHint ? ' ' + activeCh.q.hint.text : ''));
  if (b.dataset.act === 'pause') showPause();
  b.blur();
});

// ====================== input ======================
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyK'];
const GAME_KEYS = JUMP_KEYS.concat(['ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyA', 'KeyD']);
window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (state === 'play' && GAME_KEYS.includes(e.code)) e.preventDefault();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') showPause(); else if (state === 'paused') resume(); return; }
  if (JUMP_KEYS.includes(e.code) && !e.repeat) jumpQueued = true;
  keys[e.code] = true;
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'play') showPause(); });

const isTouch = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
touchUI.querySelectorAll('[data-k]').forEach(btn => {
  const k = btn.dataset.k;
  const on = e => { e.preventDefault(); audio(); touch[k] = true; if (k === 'jump') jumpQueued = true; btn.classList.add('on'); };
  const off = e => { e.preventDefault(); touch[k] = false; btn.classList.remove('on'); };
  btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off);
  btn.addEventListener('pointercancel', off); btn.addEventListener('pointerleave', off);
});

// ====================== layout & loop ======================
// The game is laid out at 1024x576 and scaled with CSS; the canvas backing store follows the real
// on-screen pixel size (capped) so it stays sharp on retina screens and big monitors.
let RES = 1;
function fit() {
  const s = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  wrap.style.transform = `translate(${(window.innerWidth - VW * s) / 2}px, ${(window.innerHeight - VH * s) / 2}px) scale(${s})`;
  const k = clamp(s * (window.devicePixelRatio || 1), 1, 2.5);
  if (Math.abs(k - RES) > 0.02) { RES = k; canvas.width = Math.round(VW * k); canvas.height = Math.round(VH * k); }
}
window.addEventListener('resize', fit); fit();

let last = performance.now(), accT = 0;
function frame(now) {
  accT += Math.min(100, now - last); last = now;
  let n = 0;
  while (accT >= 1000 / 60 && n < 5) { update(); accT -= 1000 / 60; n++; }
  render();
  requestAnimationFrame(frame);
}
showMenu();
requestAnimationFrame(frame);

// debug hook for automated playtests
window.__hop = {
  VERSION, LEVELS, settings, touch, startLevel, makeQuestion, buildLevel, onBump,
  get state() { return state; }, get lv() { return lv; }, get player() { return player; }, get activeCh() { return activeCh; },
  get event() { return event; }, get progress() { return progress; }, get run() { return run; }, get hearts() { return hearts; },
  pressJump() { jumpQueued = true; },
  step(n = 1, draw = true) { for (let i = 0; i < n; i++) update(); if (draw) render(); }, // deterministic stepping
};
})();
