/* Btuu Bunny: Number Hop — a math platformer for kids (ages 5–8).
 * Original game by Btuu Studio. Canvas 2D with locally bundled artwork.
 */
(() => {
'use strict';

// ====================== constants ======================
const VERSION = '3.2.0';
const VOYAGE = ['compare','place','clock','share','shop'];
const TOPICS = ['add','sub','pattern','shape',...VOYAGE];
const CHAPTER_SIZE=5;
const T = 48, VW = 1024, VH = 576, ROWS = 12, GY = 10;
const GLIDE_V = 1.6, GLIDE_T = 36; // ear glide: capped fall speed, frames per jump
const RAINBOW = ['#ef5350', '#ffa726', '#ffee58', '#66bb6a', '#42a5f5', '#ab47bc'];
const FONT = '"Nunito","Trebuchet MS","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d'); // swapped while sprites are pre-rendered
const wrap = document.getElementById('wrap');
const overlay = document.getElementById('overlay');
const hud = document.getElementById('hud-buttons');
const touchUI = document.getElementById('touch');

// ====================== storage ======================
const LS_SET = 'btuu.hop.settings.v1', LS_PROG = 'btuu.hop.progress.v1';
const defaultSettings = () => ({
  lang: /^zh/i.test(navigator.language || '') ? 'zh' : 'en',
  voice: true, sound: true, music: true, maxNum: 100, difficulty: 0,
  voiceLevel: 95, soundLevel: 70, musicLevel: 50,
  topics: Object.fromEntries(TOPICS.map(k=>[k,true])),
  sessionMin: 20, unlockAll: false, scarf: 0, hero: 0,
});
const defaultProgress = () => ({ unlocked: 1, seals:0, voyage: 1, chapter: 0, stars: Array(10).fill(0), diff: 1, streak: 0, miss: 0, stats: {}, clovers: Array(10).fill(0) });
function loadJSON(k, def) {
  try { const v = JSON.parse(localStorage.getItem(k)); return v ? Object.assign(def(), v) : def(); }
  catch (e) { return def(); }
}
function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
let settings = loadJSON(LS_SET, defaultSettings);
// Mode zero retains the existing adaptive history. Fixed modes leave it untouched.
const DIFFICULTY_CAP=[100,10,20,50,100];
function validDifficulty(v){return Number.isInteger(v)&&v>=0&&v<DIFFICULTY_CAP.length?v:0;}
settings.difficulty=validDifficulty(settings.difficulty);
if(![20,50,100].includes(settings.maxNum))settings.maxNum=100;
function numberLimit(mode=settings.difficulty){return Math.min(settings.maxNum,DIFFICULTY_CAP[mode]);}
function questionTier(){return [progress.diff,1,1,2,3][settings.difficulty];}
// Preserve a parent's deliberately narrow subject list on upgrade.
const priorTopics=settings.topics || {};
const restricted=Object.values(priorTopics).includes(false);
settings.topics=Object.fromEntries(TOPICS.map(k=>[k,priorTopics[k] ?? !restricted]));
if(!TOPICS.some(k=>settings.topics[k])) settings.topics.add=true;
let progress = loadJSON(LS_PROG, defaultProgress);
if(![1,2,3].includes(progress.diff))progress.diff=1;
for(const key of ['clovers','stars']) progress[key]=Array.from({length:10},(_,i)=>progress[key]?.[i]||0);
const saveSettings = () => saveJSON(LS_SET, settings);
const saveProgress = () => saveJSON(LS_PROG, progress);

// ====================== i18n ======================
const STR = {
  zh: {
    title: '布兔数学跳跳乐', subtitle: '跑一跑、跳一跳、算一算，帮布布和朋友们回到胡萝卜小屋！',
    difficulty:'题目难度', modes:['自动','入门','基础','进阶','挑战'],
    play: '开始冒险', levels: '选择关卡', parents: '家长设置', back: '返回', resume: '继续游戏',
    map: '关卡地图', next: '下一关', replay: '再玩一次', restart: '重新开始本关', paused: '暂停中',
    levelNames: ['青青草地', '蘑菇森林', '回声山洞', '云朵天空', '猫头鹰高塔','珊瑚灯塔','竹林列车','钟楼小镇','饼干工坊','星灯夜市'],
    chapters:['花园奇旅','星灯群岛'], drill:'专项练习', drillIntro:'选一个主题，玩三道题', drillDone:'练习完成！',
    topicNames:['加法','减法','找规律','认图形','比大小','十位与个位','认钟表','分饼干','购物找零'],
    levelTags: ['加法 · 图形', '减法 · 规律', '找规律', '认图形', '综合挑战','比大小','十位与个位','认钟表','分饼干','购物找零'],
    locked: '还没解锁',
    pAdd: '算一算，问号是几？', pMissing: '方框里应该填几？', pPatNum: '找规律：问号是几？',
    pPatShape: '找规律：问号处是什么？', pShapeId: '哪一个是{name}？', pShapeSides: '这个图形有几条边？',
    pShapeCount: '数一数，有几个{name}？',
    bump: '跳起来顶一顶，或点选答案', bloom: '花开啦！', attract: '自动吸取胡萝卜',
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
    controls: '← → 移动 · 空格 / ↑ 跳跃 · 空中按住跳跃键滑翔 · Esc 暂停',
    eventNames: { pair:'花灯凑十', rain: '胡萝卜雨！', bounce: '蹦蹦时刻！', bubbles: '数字泡泡！', moon: '月球漫步！' },
    eventTips: { pair:'碰一碰或点选花灯，两个数凑成十！', rain: '快接住天上掉下来的胡萝卜！', bounce: '地面变成蹦蹦床啦！', bubbles: '从小到大，按顺序碰泡泡！', moon: '身体轻飘飘，跳得好高！' },
    bubblesDone: '全都数对啦！', cloverGot: '找到四叶草！', clovers: '四叶草', sMusic: '背景音乐',
    starGot: '彩虹星星！无敌啦！', bossIntro: '猫头鹰教授：答对三道题，才能回家哦！', bossHit: ['咕咕！答对了！', '哎呀，又对了！'], bossDone: '教授认输啦！',
    wardrobe: '角色', pickHero: '选一个小伙伴', heroNames: ['布布', '咪咪', '小枫', '汤圆'], scarfTitle: '围巾', wardrobeTip: '找到更多四叶草，解锁新围巾！', needClovers: '还差 {n} 片', totalClovers: '四叶草 {n} / 30',
    studio: '← Btuu Studio 布兔游戏工作室',
  },
  en: {
    title: 'Btuu Bunny: Number Hop', subtitle: 'Run, jump and think — help Bubu and friends get home to the Carrot Cottage!',
    difficulty:'Difficulty', modes:['Auto','Starter','Basic','Explorer','Expert'],
    play: 'Start adventure', levels: 'Choose level', parents: 'For parents', back: 'Back', resume: 'Resume',
    map: 'Level map', next: 'Next level', replay: 'Play again', restart: 'Restart level', paused: 'Paused',
    levelNames: ['Green Meadow', 'Mushroom Forest', 'Echo Cave', 'Cloud Sky', 'Owl Tower','Coral Bay','Bamboo Rail','Clock Town','Cookie Mill','Lantern Fair'],
    chapters:['Garden Trail','Lantern Isles'], drill:'Practice',drillIntro:'Pick a topic for three questions',drillDone:'Practice complete!',
    topicNames:['Addition','Subtraction','Patterns','Shapes','Compare','Place value','Clocks','Sharing','Shopping'],
    levelTags: ['Addition · Shapes', 'Subtraction · Patterns', 'Patterns', 'Shapes', 'Mixed challenge','Compare','Place value','Clocks','Sharing','Shopping'],
    locked: 'Locked',
    pAdd: 'What number is the "?"', pMissing: 'What number goes in the box?', pPatNum: 'Find the pattern: what is "?"',
    pPatShape: 'Find the pattern: what goes in "?"', pShapeId: 'Which one is the {name}?',
    pShapeSides: 'How many sides does this shape have?', pShapeCount: 'Count them: how many {name}s?',
    bump: 'Jump up or tap an answer', bloom: 'Flower power!', attract: 'Carrot magnet',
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
    controls: '← → move · Space / ↑ jump · hold jump in the air to glide · Esc pause',
    eventNames: { pair:'Make ten!', rain: 'Carrot Rain!', bounce: 'Bouncy Time!', bubbles: 'Number Bubbles!', moon: 'Moon Walk!' },
    eventTips: { pair:'Tap or touch a lantern to make ten!', rain: 'Catch the falling carrots!', bounce: 'The ground is a trampoline!', bubbles: 'Pop the bubbles in order, smallest first!', moon: 'So light! Jump sky-high!' },
    bubblesDone: 'You counted them all!', cloverGot: 'A lucky clover!', clovers: 'Clovers', sMusic: 'Music',
    starGot: 'Rainbow star! Unstoppable!', bossIntro: 'Professor Hoot: answer three questions to go home!', bossHit: ['Hoo! Correct!', 'Oh my, right again!'], bossDone: 'Professor Hoot gives up!',
    wardrobe: 'Characters', pickHero: 'Pick your friend', heroNames: ['Bubu', 'Mimi', 'Maple', 'Dumpling'], scarfTitle: 'Scarves', wardrobeTip: 'Find more clovers to unlock new scarves!', needClovers: '{n} more', totalClovers: 'Clovers {n} / 30',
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
  const max = numberLimit();
  const ok = v => v >= 0 && v <= max && v !== ans;
  const base = near ? [ans - 1, ans + 1, ans + 2, ans - 2] : [ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans - 2];
  const pool = [...new Set([...extra.filter(ok), ...shuffle(base.filter(ok))])].slice(0, 2);
  for (let k = 3; pool.length < 2 && k < 200; k++) for (const v of [ans + k, ans - k]) if (pool.length < 2 && ok(v) && !pool.includes(v)) pool.push(v);
  const answers = shuffle([ans, ...pool]);
  return { answers: answers.map(N), correct: answers.indexOf(ans) };
}

function addPair(d) {
  const M = numberLimit();
  for (let i = 0; i < 400; i++) {
    let a, b;
    if (d === 1) { const top = Math.min(20, M); a = R(1, top - 1); b = R(1, top - a); }
    else {
      a = R(d===3&&M===20?2:10, M - 1); const room = M - a; if (room < 1) continue;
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
  const M = numberLimit();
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

const TOPIC_OF = { add: 'add', missing: 'add', sub: 'sub', pattern: 'pattern', shape: 'shape', ...Object.fromEntries(VOYAGE.map(k=>[k,k])) };
function resolveKind(k) {
  let en = TOPICS.filter(t=>settings.topics[t]);
  if (k==='mix' && lv) {
    const local=en.filter(t=>VOYAGE.includes(t)===(lv.li>=CHAPTER_SIZE));
    if (local.length) en=local;
  }
  if (!en.length) en = ['add', 'sub', 'pattern', 'shape'];
  if (k === 'mix') k = pick(en.concat(en.includes('add') ? ['missing'] : []));
  if (!en.includes(TOPIC_OF[k])) k = pick(en);
  return k;
}

function makeQuestion(kind, d, variant=null) {
  // Apply the chosen tier to every entry point, including drills and boss rounds.
  const mode=settings.difficulty;
  if(mode) d=questionTier();
  if(mode===1){
    if(kind==='compare'&&variant==='compareSum') variant='compare';
    if(kind==='place') variant='blocks';
    if(kind==='clock') variant='clock';
    if(kind==='share'&&variant==='plates') variant='groups';
    if(kind==='shop'&&(variant==='short'||variant==='change')) variant='coins';
  }
  if(mode===2 && kind==='clock' && ['earlier','elapsed'].includes(variant)) variant='clock';
  if(LESSONS[kind]?.includes(variant)) return festivalQuestion(kind,d,variant);
  if (VOYAGE.includes(kind)) return voyageQuestion(kind,d,variant);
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
  const s = S(), M = numberLimit();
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
  return { target, prompt: fmt(s.pShapeCount, { name }), tokens: shuffle(items), ...numChoices(k, [], true), hint: { text: s.hCount } };
}
// Each scene has a single mathematical model for its drawing, choices and review.
function clockLabel(t) {
  t=(t+720)%720;
  return (Math.floor(t/60)||12)+':'+String(t%60).padStart(2,'0');
}
function voyageQuestion(kind,d,variant) {
  const zh=settings.lang==='zh', local=(a,b)=>zh?a:b;
  const limit=Math.min(numberLimit(),[0,20,50,100][d]);
  function card(voice,model,prompt,hint,label,choices) {
    const answerLabel=String(choices.answers[choices.correct].v);
    return {kind,topic:kind,voice,model,prompt,say:prompt,tokens:[],hint:{text:hint},label,answerLabel,...choices};
  }
  if(kind==='compare'){
    const sum=settings.topics.add && (variant==='compareSum'||(!variant && d>1 && R(0,1)));
    const left=R(sum?2:1,limit-1),a=sum?R(1,left-1):left,b=left-a;
    const right=clamp(left+R(-1,1)*R(1,d===1?5:10),0,limit);
    const expr=sum?a+' + '+b:String(a);
    return card(sum?'compareSum':'compare',{a,b,right,expr},
      sum?local('先算左边，再选符号','Add first, then pick a sign'):local('中间应该放哪个符号？','Which sign fits?'),
      local('开口朝大数，一样大就用等号','Open toward the bigger number. Use = for a tie.'),
      expr+'  ?  '+right,{answers:['＜','=','＞'].map(TX),correct:1+Math.sign(left-right)});
  }
  if(kind==='place'){
    const n=R(limit===10?1:10,Math.min(99,limit)),tens=Math.floor(n/10),ones=n%10;
    const mode=variant||(d===1?'blocks':pick(['tens','ones','blocks']));
    if(mode==='blocks') return card(mode,{n,tens,ones},local('这些积木表示多少？','How many blocks?'),
      local('一长条是十，一个小方块是一','One bar is ten. One cube is one.'),
      local(tens+' 个十和 '+ones+' 个一',tens+' tens + '+ones+' ones'),numChoices(n,[tens+ones,ones*10+tens],true));
    const ten=mode==='tens',name=ten?local('十位','tens'):local('个位','ones'),val=ten?tens:ones;
    const other=shuffle([...Array(10).keys()].filter(v=>v!==val));
    return card(mode,{n,tens,ones},local(name+'上的数字是几？','Find the '+name+' digit'),
      ten?local('从右边数，第二位是十位','Count two places from the right.'):local('最右边是个位','Look at the last digit on the right.'),
      local(n+' 的'+name,name+' digit in '+n),numChoices(val,[ten?ones:tens,...other]));
  }
  if(kind==='clock'){
    const later=variant==='later'||(!variant && d===3 && R(0,1));
    const t=R(0,11)*60+(d===1&&settings.difficulty!==2?0:d<=2?R(0,1)*30:R(0,3)*15);
    const ans=t+(later?30:0);
    const times=shuffle(settings.difficulty===1?[ans,ans-60,ans+60]:[ans,ans+pick([-60,60]),ans+(later?-30:30)]);
    return card(later?'later':'clock',{t},later?local('半小时后是几点？','What time in half an hour?'):local('现在是几点？','What time is it?'),
      later?local('长针再走半圈，短针也向前走','Move the long hand half a turn forward.'):local('短针看小时，长针一大格是 5 分钟','Short hand for hours. Each big step is 5 minutes.'),
      later?clockLabel(t)+local(' 再过半小时',' + 30 min'):local('读钟面 ','Read clock ')+clockLabel(t),
      {answers:times.map(x=>TX(clockLabel(x))),correct:times.indexOf(ans)});
  }
  if(kind==='share'){
    const count=R(2,d===1?2:d===2?3:4),each=R(2,d===1?4:5),total=count*each;
    const share=variant==='share'||(!variant && d>1 && R(0,1));
    return card(share?'share':'groups',{count,each,total},
      share?local(total+' 块饼干分给 '+count+' 人，每人几块？','Share '+total+' cookies among '+count+'. How many each?'):local('一共有几块饼干？','How many cookies in all?'),
      share?local('每人一块，一轮一轮地分','Give one to each friend, then repeat.'):local('每盘一样多，一盘一盘加起来','Count the same amount for every plate.'),
      share?total+' ÷ '+count+' = ?':Array(count).fill(each).join(' + ')+' = ?',
      numChoices(share?each:total,[share?count:each],true));
  }
  if(variant==='change'||(!variant && d>1 && R(0,1))){
    const paid=pick([10,20,50,100].filter(x=>x<=limit)),price=R(Math.ceil(paid*.3),paid-1);
    return card('change',{paid,price},local('买一盏灯笼，应找回多少？','How much change for one lantern?'),
      local('用付的钱减去灯笼的价钱','Subtract the price from the amount paid.'),
      paid+' − '+price+' = ?',numChoices(paid-price,[price],true));
  }
  const coins=[],n=R(2,Math.min(d+2,4));
  let total=0;
  for(let i=0;i<n;i++){
    const value=pick([1,2,5,10].filter(x=>x<=limit-total-(n-i-1)));
    coins.push(value);total+=value;
  }
  coins.sort((a,b)=>b-a);
  return card('coins',{coins},local('金币加起来值多少？','How much are these coins worth?'),
    local('看金币上的数，从最大的开始加','Add the values, starting with the biggest.'),
    coins.join(' + ')+' = ?',numChoices(total,[n,total-coins.at(-1)],true));
}

function questionFor(ch){
  let kind=resolveKind(ch.kind);
  if(ch.type==='boss' && lv.li>=CHAPTER_SIZE){
    const pool=VOYAGE.filter(k=>settings.topics[k] && !ch.reviewed?.includes(k));
    if(pool.length) kind=pick(pool);
    (ch.reviewed??=[]).push(kind);
  }
  const seen=run.results.filter(r=>r.topic===kind);
  const d=settings.difficulty?questionTier():VOYAGE.includes(kind)?Math.min(progress.diff,1+seen.length+(ch.type==='boss'?1:0)):progress.diff;
  let variant=kind===ch.kind?ch.variant:null;
  if(lv.practice && VOYAGE.includes(kind)) {
    const steps={compare:['compare','compare','compareSum'],place:['blocks','tens','ones'],
      clock:['clock','clock','later'],share:['groups','share','share'],shop:['coins','coins','change']};
    variant=steps[kind][lv.challenges.indexOf(ch)];
  }
  // Rotate the middle practice exercise, and vary revision after the introductory run.
  const catalogue=LESSONS[kind];
  if(catalogue){
    const turn=Math.floor((progress.stats[kind]?.n||0)/3);
    if(lv.practice && lv.challenges.indexOf(ch)===1) variant=catalogue[turn%2];
    if(ch.type==='boss' && R(0,1)) variant=pick(catalogue);
    if(ch.kind!==kind && ch.type!=='boss' && seen.length%3!==0) variant=catalogue[seen.length%3-1];
  }
  let q;
  for(let i=0;i<10;i++) {
    q=makeQuestion(kind,d,variant);
    q.difficulty=settings.difficulty;q.tier=d;
    if(!seen.some(r=>r.label===q.label)) break;
  }
  return q;
}
// Two additional hands-on models per subject. Answers are calculated from the pictured objects.
const LESSONS={
  add:['join','hops'],sub:['leave','hidden'],pattern:['stairs','repeat'],
  shape:['corners','shadow'],compare:['largest','smallest'],place:['compose','tenMore'],
  clock:['earlier','elapsed'],share:['plates','refill'],shop:['checkout','short']
};
const LESSON_TEXT={"join":["两篮草莓，一共有几颗？","How many strawberries in both baskets?","先数左边，再接着数右边。","Count the left basket, then keep counting."],
  "hops":["小兔往前跳，最后落在哪个数上？","Where will the bunny land?","从起点开始，顺着箭头数一数。","Start at the flag and follow the hops."],
  "leave":["摘走了一些苹果，还剩几个？","How many apples are left?","打了叉的已经摘走啦。","Skip the apples with crosses."],
  "hidden":["有几只小蘑菇藏在叶子后面？","How many mushrooms are hiding?","从总数里，减掉看得见的。","Subtract the ones you can see."],
  "stairs":["下一座水晶塔，要用几块水晶？","How many crystals in the next tower?","比一比，相邻两座塔差几块。","Find the difference between neighboring towers."],
  "repeat":["数字在排队，接下来是谁？","Which number comes next?","找出重复出现的一小组。","Find the group that repeats."],
  "corners":["数一数，这个图形有几个角？","How many corners does this shape have?","从最上面开始，绕一圈数一数。","Start at the top and go all the way around."],
  "shadow":["转一转，找出影子对应的图形。","Which shape matches this shadow?","转个方向，形状还是一样的。","Turning a shape does not change it."],
  "largest":["哪一个数最大？","Which number is the biggest?","先看十位，再看个位。","Compare tens first, then ones."],
  "smallest":["哪一个数最小？","Which number is the smallest?","想想数数的时候，谁最先出现？","Which comes first when you count?"],
  "compose":["把十位和个位合起来，会是几呢？","Put the tens and ones together.","一个十，就相当于十个一。","One ten is the same as ten ones."],
  "tenMore":["再添一捆竹子，现在有多少根？","Add another bundle. How many bamboo sticks now?","每一捆都是十根，散着的不用变。","Add ten and keep the ones the same."],
  "earlier":["半小时以前，是几点呢？","What time was it half an hour ago?","把长针往回拨半圈。","Turn the long hand back half a turn."],
  "elapsed":["从左边到右边，过了多少分钟？","How many minutes have passed?","顺着长针走，一大格是五分钟。","Count five minutes for each big step."],
  "plates":["每盘放一样多，要用几个盘子？","How many plates will we need?","每装满一盘，就记一次。","Count once for each full plate."],
  "refill":["两盘一样多，右边还缺几块？","How many more cookies does the right plate need?","两边一一配对，再找找空位。","Match the cookies and count the empty spaces."],
  "checkout":["买下这两样东西，一共要花多少？","How much do these two things cost together?","把两个价签上的数字加起来。","Add the prices on the two tags."],
  "short":["买这盏灯笼，还差多少钱？","How much more do you need for the lantern?","从已有的钱开始，数到标价。","Count up from what you have to the price."]};
function festivalQuestion(kind,d,v){
  const zh=settings.lang==='zh', tr=(a,b)=>zh?a:b;
  const limit=Math.min(numberLimit(),[0,20,50,100][d]);
  const [title,en,help,enHelp]=LESSON_TEXT[v];
  let prompt=tr(title,en),model,label,value,choices;
  switch(v){
    case 'join': case 'hops': {
      const b=R(1,d+3),a=v==='hops'?R(1,limit-b):R(1,d+3);
      model={a,b};value=a+b;label=a+' + '+b+' = ?';break;
    }
    case 'leave': case 'hidden': {
      const a=R(4,d===1?7:10),b=R(1,a-1);
      model={a,b};value=a-b;label=a+' − '+b+' = ?';break;
    }
    case 'stairs': {
      const step=R(1,d),start=R(1,3);
      model={step,start};value=start+3*step;
      label=[start,start+step,start+2*step,'?'].join('  ');break;
    }
    case 'repeat': {
      const low=R(1,limit-3),a=low,b=low+R(1,3);
      const unit=d===1?[a,b]:pick([[a,a,b],[a,b,b],[b,a,a],[b,b,a]]);
      const seq=unit.concat(unit,unit.slice(0,R(0,unit.length-1)));
      model={seq,unit};value=unit[seq.length%unit.length];
      label=seq.join('  ')+'  ?';choices=numChoices(value,[a,b],true);break;
    }
    case 'corners': {
      const count=pick(d===1?[3,4]:[3,4,5,6,8]);
      model={count};value=count;
      label=tr('数角 · ','Corners · ')+tr(({3:'三角形',4:'四边形',5:'五边形',6:'六边形',8:'八边形'})[count],({3:'Triangle',4:'Square',5:'Pentagon',6:'Hexagon',8:'Octagon'})[count]);break;
    }
    case 'shadow': {
      const shapes=shuffle(settings.difficulty===1?['circle','triangle','square','star']:['star','triangle','heart','square','circle','pentagon']).slice(0,3);
      const correct=R(0,2),s=shapes[correct],color=shuffle([...COLORS]);
      model={s,angle:pick([.47,1.05,2.65])};
      choices={correct,answers:shapes.map((shape,i)=>SH(shape,color[i]))};
      label=tr('找影子','Shadow');value=SHAPE_NAME[settings.lang][s];break;
    }
    case 'largest': case 'smallest': {
      const nums=shuffle(Array.from({length:limit},(_,i)=>i+1)).slice(0,3);
      value=(v==='largest'?Math.max:Math.min)(...nums);
      model={nums};label=(v==='largest'?tr('最大 ','Largest '):tr('最小 ','Smallest '))+nums.join(' · ');
      const options=shuffle(nums.slice());choices={answers:options.map(N),correct:options.indexOf(value)};break;
    }
    case 'compose': case 'tenMore': {
      const a=v==='compose'?R(10,Math.min(99,limit)):R(1,limit-10);
      const tens=Math.floor(a/10),ones=a%10;
      model={tens,ones,a};value=v==='compose'?a:a+10;
      label=v==='compose'?tr(tens+' 个十和 '+ones+' 个一',tens+' tens + '+ones+' ones'):a+' + 10 = ?';
      choices=numChoices(value,[v==='compose'?ones*10+tens:a,a+1],true);break;
    }
    case 'earlier': case 'elapsed': {
      const t=R(0,11)*60+(d===1?R(0,1)*30:R(0,3)*15);
      const delta=v==='earlier'?-30:pick(d===1?[5,10,15]:[5,10,15,20,25,30,45].filter(n=>n<=limit));
      model={t,delta};
      if(v==='earlier') {
        const options=shuffle([t,t-30,t+30]);value=clockLabel(t-30);
        choices={answers:options.map(n=>TX(clockLabel(n))),correct:options.indexOf(t-30)};
        label=clockLabel(t)+' − 30 min';
      } else {
        value=delta;label=clockLabel(t)+' → '+clockLabel(t+delta)+tr('，几分钟？',' (min)'); 
        const options=shuffle([value,...shuffle([5,10,15,20,25,30,45].filter(n=>n!==value&&n<=limit)).slice(0,2)]);
        choices={answers:options.map(N),correct:options.indexOf(value)};
      }break;
    }
    case 'plates': {
      const each=R(2,d===1?3:5),count=R(2,d===1?3:4),total=each*count;
      model={each,total};value=count;label=total+' ÷ '+each+' = ?';
      prompt=tr(total+' 块饼干，每盘放 '+each+' 块，要几盘？',total+' cookies, '+each+' per plate. How many plates?');break;
    }
    case 'refill': {
      const a=R(3,5),b=R(1,a-1);
      model={a,b};value=a-b;label=b+' + ? = '+a;break;
    }
    case 'checkout': case 'short': {
      const a=R(2,Math.min(40,limit-2)),b=v==='short'?R(a+1,limit):R(1,limit-a);
      value=v==='short'?b-a:a+b;model={a,b};
      label=v==='short'?a+' + ? = '+b:a+' + '+b+' = ?';break;
    }
  }
  return {kind,topic:kind,festival:true,voice:v,model,prompt,say:prompt,tokens:[],hint:{text:tr(help,enHelp)},
    label,answerLabel:String(value),...(choices||numChoices(value,[],true))};
}
// ====================== levels ======================
// Segment plans. ':clover' hides one of the level's three lucky clovers in that segment.
// Safety rules: nothing that launches the bunny (shroom, fluff, bell) sits right before a pit,
// and bridge pits are 10 tiles wide so they cannot be crossed by jump + glide before the question is solved.
// 'hop' / 'fly' = hopping and flying critters, 'lift' / 'liftv' = moving platforms, 'crate:star' = rainbow star, 'boss' = Professor Hoot.
const LEVELS = [
  { theme: 0, bell: 'rain', plan: ['garden', 'crate', 'plat', 'gate:add', 'steps:clover', 'enemy', 'bridge:add', 'shroom:clover', 'pitp', 'fly', 'gate:shape', 'bell', 'enemy', 'bridge:pattern', 'crate:clover', 'lift', 'crate:star', 'enemy2', 'gate:add', 'goal'] },
  { theme: 1, bell: 'bounce', plan: ['garden', 'enemy', 'gate:sub', 'shroom:clover', 'pit', 'bridge:add', 'steps', 'hop', 'gate:sub', 'bell', 'enemy', 'bridge:pattern', 'fluff:clover', 'lift', 'crate:star', 'enemy2', 'liftv:clover', 'gate:missing', 'goal'] },
  { theme: 2, bell: 'bubbles', plan: ['garden', 'crate', 'gate:pattern', 'plat:clover', 'hop', 'bridge:pattern', 'steps', 'fluff:clover', 'landing', 'lift', 'gate:shape', 'bell', 'enemy2', 'bridge:pattern', 'shroom:clover', 'fly', 'crate:star', 'hop', 'gate:missing', 'goal'] },
  { theme: 3, bell: 'moon', plan: ['garden', 'lift', 'gate:shape', 'fluff:clover', 'pitp', 'bridge:shape', 'fly', 'steps:clover', 'gate:pattern', 'bell', 'enemy', 'liftv', 'pitp', 'bridge:shape', 'crate:star', 'enemy2', 'crate:clover', 'gate:add', 'goal'] },
  { theme: 4, bell: 'echo', plan: ['garden', 'gate:add', 'hop', 'shroom:clover', 'bridge:sub', 'plat', 'gate:pattern', 'lift', 'enemy2', 'bell', 'bridge:shape', 'steps', 'fluff:clover', 'gate:missing', 'pit', 'crate:star', 'enemy2', 'fly', 'liftv:clover', 'bridge:sub', 'boss', 'goal'] },
  { theme:0, scene:'laguna', bell:'dive', plan:['garden','gate:compare:compare','pier:clover','bridge:compare:compare','fly','shroom:clover','crate','gate:compare:compareSum','bell','steps','bridge:compare:compareSum','lift','crate:star','enemy2','plat:clover','gate:compare:compareSum','goal'] },
  { theme:1, scene:'railway', bell:'express', plan:['garden','plat:clover','gate:place:blocks','train','hop','bridge:place:blocks','liftv:clover','gate:place:tens','bell','train','bridge:place:ones','crate:star','enemy2','steps:clover','gate:place','goal'] },
  { theme:4, scene:'clocktown', bell:'chime', plan:['garden','gate:clock:clock','liftv:clover','fly','bridge:clock:clock','lift','steps','gate:clock:clock','bell','pier:clover','bridge:clock:later','train','shroom:clover','gate:clock:later','goal'] },
  { theme:3, scene:'bakery', bell:'cake', plan:['garden','gate:share:groups','fluff:clover','fly','bridge:share:groups','crate:clover','lift','gate:share:share','bell','shroom:clover','bridge:share:share','steps','crate:star','hop','gate:share:share','goal'] },
  { theme:4, scene:'lantern', bell:'pair', plan:['garden','gate:shop:coins','pier:clover','bridge:shop:coins','hop','gate:shop:change','liftv:clover','bell','bridge:shop:change','train','gate:shop:change','crate:star','enemy2','fluff:clover','bridge:shop','boss','goal'] },
];

// Each itinerary includes one new picture puzzle on each side of the bell.
const FIELD_TRIPS=[
  [5,'add:join',12,'add:hops'],[5,'sub:leave',14,'sub:hidden'],
  [4,'pattern:repeat',13,'pattern:stairs'],[4,'shape:shadow',13,'shape:corners'],
  [4,'sub:hidden',12,'add:hops'],[3,'compare:largest',10,'compare:smallest'],
  [4,'place:compose',10,'place:tenMore'],[4,'clock:elapsed',10,'clock:earlier'],
  [3,'share:refill',10,'share:plates'],[4,'shop:checkout',10,'shop:short']
];
for(const [i,[a,left,b,right]] of FIELD_TRIPS.entries()){
  const l=LEVELS[i];
  l.plan.splice(b,0,'gate:'+right); l.plan.splice(a,0,'gate:'+left);
}
function buildLevel(li,practice=null) {
  const L = LEVELS[li], cols = [];
  const plan=practice?['garden','gate:'+practice,'plat','bridge:'+practice,'gate:'+practice,'goal']:L.plan;
  const lv = { li, practice, scene:L.scene, theme: L.theme, trails: [], carrots: [], enemies: [], challenges: [], checkpoints: [], goal: null, blocks: new Map(), bumps: new Map(),
    crates: new Map(), clovers: [], shrooms: [], fluffs: [], bell: null, movers: [], shots: [], owl: null };
  let x = 0;
  const ensure = n => { while (cols.length < n) cols.push(new Array(ROWS).fill('.')); };
  const set = (cx, cy, c) => { ensure(cx + 1); cols[cx][cy] = c; };
  const ground = (cx, top = GY) => { ensure(cx + 1); for (let y = top; y < ROWS; y++) cols[cx][y] = '#'; };
  const carrot = (cx, cy) => lv.carrots.push({ x: (cx + 0.5) * T, y: (cy + 0.5) * T, got: false });
  const flat = (n, c = true) => { for (let i = 0; i < n; i++) { ground(x + i); if (c && i % 3 === 1) carrot(x + i, GY - 2); } x += n; };
  const enemy = (cx, kind = 'walk') => lv.enemies.push(kind === 'fly'
    ? { kind, x: cx * T + 7, y: (GY - 3) * T, w: 34, h: 28, vx: -0.9, vy: 0, dead: false, deadT: 0, onGround: false, t: 0, y0: (GY - 3) * T, x0: cx * T + 7 }
    : { kind, x: cx * T + 5, y: GY * T - 30, w: 38, h: 30, vx: kind === 'hop' ? -1.3 : -1.1, vy: 0, dead: false, deadT: 0, onGround: false, t: R(0, 50) });
  const mover = (ax, ay, bx, by, sp) => lv.movers.push({ x: ax, y: ay, ax, ay, bx, by, w: 120, h: 18, t: 0, sp, dx: 0, dy: 0 });
  const checkpoint = cx => lv.checkpoints.push({ x: cx, on: false });
  const clover = (cx, cy, inCrate = false) => { lv.clovers.push({ x: (cx + 0.5) * T, y: (cy + 0.5) * T, got: false, i: lv.clovers.length, inCrate }); return lv.clovers.length - 1; };
  const crate = (cx, cy, kind) => { set(cx, cy, 'C'); lv.crates.set(cx + ',' + cy, kind === 'clover' ? { kind, used: false, i: clover(cx, cy - 1, true) } : { kind, used: false }); };
  const wall = (ch, cx) => { for (let y = 0; y < GY; y++) { set(cx, y, 'G'); ch.tiles.push([cx, y]); } };
  const addBlocks = (ch, s, offs) => offs.forEach((o, i) => { set(s + o, 6, 'A'); lv.blocks.set((s + o) + ',6', { ch, i, state: '' }); });
  // The opening arc teaches jumping. Restored bridges carry an easier trail.
  function trail(start, bridge = null) {
    // The farthest open field ends before the first hazard. Later worlds
    // introduce a short hop, a delayed jump, a glide and a longer last step.
    const layout = [
      [[0,42],[1.12,143],[2.24,182],[3.36,143],[4.48,42]],
      [[0,42],[1,106],[2,128],[3,88],[4.7,42]],
      [[0,42],[1.45,42],[2.55,143],[3.65,182],[5.2,88]],
      [[0,42],[1.2,152],[2.42,189],[3.9,172],[5.5,146]],
      [[0,42],[1.2,152],[2.42,191],[3.95,94],[5.55,42]]
    ][li%CHAPTER_SIZE];
    const flowers = layout.map(([dx,dy],i) => ({
      x: (start + (bridge ? i * 1.85 : dx)) * T,
      y: GY * T - (bridge ? 42 : dy), hit: false
    }));
    lv.trails.push({flowers, bridge, count: 0});
  }
  checkpoint(2);
  for (const step of plan) {
    const [name, arg, variant] = step.split(':');
    switch (name) {
      case 'landing': flat(8); break; // allow a full puff glide to land before the lift
      case 'garden': flat(12, false); trail(5.65); break;
      case 'pier': { // three rising and falling pontoons over a safe lower path
        const s=x; flat(16,false);
        for(let i=0;i<3;i++){
          const ax=(s+2+4*i)*T;
          mover(ax,8.4*T,ax,(i===1?4.7:6.3)*T,.023);
          lv.movers.at(-1).t=i*1.65;
          for(let k=0;k<2;k++) carrot(s+2+4*i+k,i===1?3:5);
        }
        if(arg==='clover') clover(s+7,2);
        break;
      }
      case 'train': { // two connected carriages run alongside the track
        const s=x; flat(20,false);
        for(let i=0;i<2;i++) {
          const ax=(s+1+i*2.55)*T;
          mover(ax,7*T,ax+12*T,7*T,.026);
          lv.movers.at(-1).car=i+1;
        }
        for(let i=0;i<7;i++) carrot(s+3+i*2,5-Math.sin(i*Math.PI/6)*2);
        break;
      }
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
        crate(s + 2, 6, 'carrot'); crate(s + 3, 6, arg === 'clover' ? 'clover' : arg === 'star' ? 'star' : 'carrot'); crate(s + 4, 6, 'carrot'); break;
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
        lv.bell = { x: (s + 3.5) * T, y: 8.9 * T, rung: false, type: ((L.bell==='pair'&&!settings.topics.add)||(L.bell==='bubbles'&&!settings.topics.pattern))?'rain':L.bell, x0: s, x1: s + 26, swing: 0 };
        break;
      }
      case 'enemy': flat(10); enemy(x - 4); break;
      case 'hop': flat(11); enemy(x - 4, 'hop'); break;
      case 'fly': { // a buzzing critter: safe on the ground, a springboard if you land on it
        const s = x; flat(11, false); enemy(s + 6, 'fly');
        for (let i = 0; i < 5; i++) carrot(s + 3.5 + i, 2.4 + Math.abs(i - 2) * 0.5); break;
      }
      case 'lift': { // a wide pit crossed on a moving platform
        flat(2, false); const s = x; ensure(s + 8);
        mover(s * T + 6, GY * T - 6, (s + 8) * T - 126, GY * T - 6, 0.018);
        for (let i = 1; i < 7; i += 2) carrot(s + i + 0.5, 6.6);
        x = s + 8; flat(2, false); break;
      }
      case 'liftv': { // a platform that rides up to a high ledge
        const s = x; flat(12, false);
        mover((s + 2) * T, (GY - 1) * T, (s + 2) * T, 3.7 * T, 0.016);
        for (let i = 6; i <= 9; i++) { set(s + i, 4, '='); carrot(s + i, 3); }
        if (arg === 'clover') clover(s + 7.5, 1.2);
        break;
      }
      case 'boss': { // Professor Hoot: three questions in a row
        const s = x; flat(17, false); checkpoint(s + 1);
        const ch = { kind: 'mix', type: 'boss', x0: s + 2, x1: s + 13, q: null, solved: false, attempts: 0, tiles: [], solvedT: 0, showHint: false, hp: 3, wait: 0 };
        addBlocks(ch, s, [4, 6, 8]); wall(ch, s + 13);
        lv.owl = { x: (s + 11) * T, y: 6.5 * T, hp: 3, max: 3, hit: 0, out: 0, ch };
        lv.challenges.push(ch); break;
      }
      case 'enemy2': flat(14); enemy(x - 10); enemy(x - 4); break;
      case 'pit': flat(2, false); for (let i = 0; i < 3; i++) carrot(x + i, 6); ensure(x + 3); x += 3; flat(2, false); break;
      case 'pitp':
        flat(2, false); ensure(x + 6); set(x + 2, 8, '='); set(x + 3, 8, '='); carrot(x + 2, 7); carrot(x + 3, 7);
        x += 6; flat(2, false); break;
      case 'gate': {
        const s = x; flat(12, false); checkpoint(s + 1);
        const ch = { kind: arg, variant, type: 'gate', x0: s + 2, x1: s + 10, q: null, solved: false, attempts: 0, tiles: [], solvedT: 0, showHint: false };
        addBlocks(ch, s, [3, 5, 7]);
        for (let y = 0; y < GY; y++) { set(s + 10, y, 'G'); ch.tiles.push([s + 10, y]); }
        lv.challenges.push(ch); break;
      }
      case 'bridge': {
        const s = x; flat(9, false); checkpoint(s + 1);
        const ch = { kind: arg, variant, type: 'bridge', x0: s + 1, x1: s + 19, q: null, solved: false, attempts: 0, tiles: [], solvedT: 0, showHint: false };
        addBlocks(ch, s, [2, 4, 6]);
        ensure(s + 19);
        for (let i = 9; i < 19; i++) { set(s + i, GY, 'b'); ch.tiles.push([s + i, GY]); }
        trail(s + 10.3, ch);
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
// ====================== Audio mixer and Foley ======================
// One context, three volume faders. Only an input gesture can open the mixer.
let actx = null, mixer = null;
const audioChannels = ['voice', 'sound', 'music'];
function levelOf(k) {
  return settings[k] ? clamp(+settings[k + 'Level'] || 0, 0, 100) / 100 : 0;
}
function gainTo(node, value = 1) {
  const g = actx.createGain();
  g.gain.value = value; g.connect(node);
  return g;
}
function fadeTo(node, value, seconds = .035) {
  const p = node.gain, t = actx.currentTime;
  p.cancelScheduledValues(t); p.setTargetAtTime(value, t, seconds);
}
function setMix(instant = false) {
  if (!mixer) return;
  for (const k of audioChannels) {
    if (instant) mixer[k].gain.value = levelOf(k);
    else fadeTo(mixer[k], levelOf(k));
  }
}
function duckMusic(talking) {
  if (!mixer) return;
  const tau = talking ? .028 : .22;
  fadeTo(mixer.score, talking ? .23 : 1, tau);
  fadeTo(mixer.foley, talking ? .45 : 1, tau);
}
function audio() {
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return null; }
    const limiter = actx.createDynamicsCompressor();
    limiter.threshold.value = -5; limiter.knee.value = 6;
    limiter.ratio.value = 12; limiter.attack.value = .003; limiter.release.value = .16;
    limiter.connect(actx.destination);
    mixer = {master: gainTo(limiter, .95), waves: {}, sources: new Set()};
    for (const k of audioChannels) mixer[k] = gainTo(mixer.master);
    mixer.score = gainTo(mixer.music);
    mixer.foley = gainTo(mixer.sound);
    setMix(true);
    // Deterministic stereo room and noise buffers. Do not consume the game's RNG.
    let seed = 1091;
    const noise = () => ((seed = Math.imul(seed, 16807) >>> 0) / 2147483648 - 1);
    const rate = actx.sampleRate;
    mixer.noise = actx.createBuffer(1, Math.ceil(rate * .55), rate);
    const x = mixer.noise.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = noise();
    const ir = actx.createBuffer(2, Math.ceil(rate * .85), rate);
    for (let c = 0; c < 2; c++) {
      const y = ir.getChannelData(c);
      let lp = 0;
      for (let i = Math.floor(.016 * rate); i < y.length; i++) {
        lp += .34 * (noise() - lp); y[i] = lp * Math.pow(1 - i/y.length, 3);
      }
    }
    const room = actx.createConvolver(); room.buffer = ir;
    room.connect(mixer.score); mixer.send = gainTo(room, .24);
    for (const [name, partials] of Object.entries({
      wood:[1,.16,.07,.025,.15,.025,.02,.01,.018],
      felt:[1,.33,.16,.11,.025,.04,.014,.009,.008],
      pipe:[1,.055,.16,.04,.018,.02,.014],
      string:[1,.4,.3,.17,.13,.095,.07,.032,.017,.009],
      round:[1,.44,.19,.087,.04,.015],
      glass:[1,.07,.018,.12,.002,.07]
    })) {
      mixer.waves[name] = actx.createPeriodicWave(new Float32Array(partials.length+1), Float32Array.from([0,...partials]));
    }
  }
  if (actx.state !== 'running') actx.resume().catch(()=>{});
  return actx;
}
// Exponential tails end at silence, even when pausing mid-note.
function playNode(src, dest, t, dur, vol, attack, hold, pan, wet, oscillator=src) {
  const g = actx.createGain(), p = g.gain;
  p.setValueAtTime(0,t); p.linearRampToValueAtTime(vol, t + attack);
  if (hold) p.linearRampToValueAtTime(vol * .75, t + hold);
  p.exponentialRampToValueAtTime(.00002, t + dur);
  src.connect(g);
  let out = g;
  if (pan && actx.createStereoPanner) {
    out = actx.createStereoPanner(); out.pan.value = pan; g.connect(out);
  }
  out.connect(dest);
  if (wet) out.connect(mixer.send);
  mixer.sources.add(oscillator);
  oscillator.onended = () => mixer.sources.delete(oscillator);
  oscillator.start(t); oscillator.stop(t + dur + .008);
}
function instrument(dest, t, freq, timbre, amp, dur, pan = 0, attack = .006, hold = 0, end = 0, wet = false) {
  const o = actx.createOscillator();
  if (mixer.waves[timbre]) o.setPeriodicWave(mixer.waves[timbre]); else o.type = timbre;
  o.frequency.setValueAtTime(freq, t);
  if (end) o.frequency.exponentialRampToValueAtTime(end, t + dur * .78);
  playNode(o, dest, t, dur, amp, attack, hold, pan, wet);
}
function brush(dest, t, freq, amp, dur, pan = 0, q = .82, attack = .003) {
  const s = actx.createBufferSource(), f = actx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  s.buffer = mixer.noise; s.connect(f);
  playNode(f, dest, t, dur, amp, attack, 0, pan, false, s);
}
function stopSceneAudio() {
  stopVoice(); music.next = 0; music.preview = 0;
  if (!mixer) return;
  const end = actx.currentTime + .028;
  for (const src of mixer.sources) src.stop(end);
  mixer.sources.clear();
  for (const dest of [mixer.music, mixer.sound]) {
    const p = dest.gain;
    p.cancelScheduledValues(actx.currentTime);
    p.setTargetAtTime(0,actx.currentTime,.007);
  }
}
function fxOn() { return !!mixer && levelOf('sound') && !document.hidden; }
const noteHz = midi => 440 * 2 ** ((midi - 69)/12);
function tone(f, d, type='wood', vol=.07, f2=0, delay=0, pan=0) {
  if (fxOn()) instrument(mixer.foley, actx.currentTime + delay, f, type, vol, d, pan, .005, 0, f2);
}
function puff(f,vol,d,delay=0) {
  if (fxOn()) brush(mixer.foley, actx.currentTime + delay, f, vol, d);
}
function chime(n, delay=0, vol=.105, dur=.5, pan=0) {
  const f = noteHz(n);
  tone(f,dur,'glass',vol,0,delay,pan);
  tone(f*2.007,dur*.55,'sine',vol*.26,0,delay+.004,pan);
  tone(f*1.004,dur*1.3,'sine',vol*.36,0,delay+.032,-pan);
}
function sparkle(notes, spacing=.085, vol=.095) {
  notes.forEach((n,i)=>chime(n,i*spacing,vol,i===notes.length-1 ? .85:.42, i%2 ? .25:-.25));
}
let lastCarrot = -1, carrotStep = 0, hopStep = 0;
const sfx = {
  jump() {
    const f = [302,324,302,340][hopStep++%4];
    tone(f,.235,'pipe',.107,f*2.22); tone(f*.52,.12,'round',.098,f*.83);
    puff(1400,.041,.125);
  },
  land(v) {
    const weight = Math.min(1,v/11);
    tone(164,.175,'round',.14*weight,73); puff(720,.14*weight,.108);
    puff(2600,.038*weight,.13,.022);
  },
  petal(i) { chime([72,76,79,81,84][i%5],0,.137,.68,(i-2)*.15); },
  select() { tone(555,.122,'wood',.111,750); tone(940,.15,'sine',.047,1000,.032); },
  carrot() {
    if (!fxOn()) return;
    const t = actx.currentTime, gap = t - lastCarrot;
    if (gap < .082) return;
    if (gap > .58) carrotStep = 0;
    lastCarrot = t;
    const n = [76,79,81,84,88,84,81,79][carrotStep++%8];
    tone(noteHz(n),.19,'wood',gap<.2 ? .065:.093,0,0,.12);
    tone(noteHz(n+7),.18,'sine',.046,0,.048,-.12);
  },
  correct() { sparkle([72,76,79,84]); tone(262,.52,'felt',.105,0,.05); },
  wrong() {
    tone(392,.26,'felt',.103,370); tone(330,.34,'wood',.092,349,.14);
  },
  stomp() { tone(310,.15,'round',.128,105); puff(980,.09,.095); },
  hurt() { tone(460,.24,'pipe',.092,260); tone(285,.26,'wood',.078,176,.13); },
  bump() { tone(238,.108,'wood',.092,174); puff(880,.062,.074); },
  flag() { sparkle([69,76,81],.091,.081); },
  win() {
    sparkle([67,72,76,79,81,79,84],.116,.12);
    [48,53,55,48].forEach((n,i)=>tone(noteHz(n),.74,'round',.112,0,i*.232));
    [64,67,72,76].forEach(n=>tone(noteHz(n),1.3,'felt',.073,0,.696));
    puff(5300,.047,.42,.69);
  },
  boing() { tone(144,.34,'round',.126,676); tone(416,.23,'pipe',.061,811,.078); },
  clover() { sparkle([76,79,83,86,88],.066); },
  bell() { sparkle([72,76,79,84,88,91],.091); },
  star() { sparkle([69,72,76,81,84,88],.055); puff(4600,.042,.4); },
  hoot() { tone(394,.26,'pipe',.133,353); tone(346,.42,'pipe',.117,285,.2); },
  pop(n) { tone(noteHz(62 + [0,2,4,5,7,9,11,12][n%8]),.164,'sine',.12,990); },
  bridge(i) { tone(noteHz([60,64,67,69,72,76,79,81][i%8]),.226,'wood',.064); }
};
// ====================== The Carrot Cottage Songbook ======================
// One character per eighth note. Lowercase is an octave up, '-' sustains,
// '.' rests. The second eight bars answer the first eight.
const songbook = [
  {name:'Clover postcard', bpm:116, swing:.065, lead:'wood', key:0,
    chords:'C Am F G Em Am Dm G F G Em Am Dm G C G',
    tune:'E-GA-G.E c--A.GE. F-Ac-A.F G--.D.E. E-GB-G.E A--c.BA. F-AF-ED. G--.G.AB c-cA-.FA B--d.BG. e-dB-.GE c--.AGE. F-Ac-A.F D-GB-AG. E--G.c-. B-AG-.D.'},
  {name:'Under the mushroom hats', bpm:100, swing:.16, lead:'pipe', key:-3,
    chords:'F F C Am Dm G C C Am Em F G Dm G C C',
    tune:'.A.c-AGF .F.A--.F E-.G.cGE .A.C-E-. D-.F.A-D B-AG..DB c---.G.E .CDE-.G. A-.c.e-c .B.G-E-. F-AC-.AF .G.A-B-d .d.c-A.F G-.B.dBG c-.G.-EC .G.E-.C.'},
  {name:'Glowworm lanterns', bpm:84, swing:0, lead:'glass', key:0,
    chords:'Am F C G Am Em Dm Em F G Am Em F Dm Em Am',
    tune:'A--.e-.c .A--.G.. E--.G-.c B---.G.. A--.c-.e .B--.G.. F-.A.D-. E---.... c--.e-.f d--.B-.G .A.c.e-- B--.G... A--c-.AF D--.F-.A G-.E.B-. A---....'},
  {name:'Paper kite waltz', bpm:123, swing:0, lead:'pipe', key:2,
    chords:'C Em F C Dm Am Dm G C Em F Am Dm G C G',
    tune:'E-G-c- B--.G- A-c-AF G--.E- D-F-A- c--.A- F-ED-F G---.. e-dc-G B--.G- A-GF-A c---.A d-cA-F G-AB-d c--.GE D--.G-'},
  {name:'The professor’s clock', bpm:121, swing:.035, lead:'string', key:-2,
    chords:'Am Em F Em Dm Am F G Am C Dm Em F G Em Am',
    tune:'A.EA.c.B G.EG.BA. F.CF.A.c B--.G-E. A.DF.A.G E.CE.A-. F-AC.F-A B--.B.cd e.Ae.c.A G.EG.c-. d.Ad.F.A B.GB.e-. c-AG.F.A d-BG.D.B E-GB-.GE A---.E..'},
  {name:'Sea glass',bpm:110,swing:.055,lead:'pipe',key:3,
    chords:'C G Am F C Dm F G Em Am Dm G F G C G',
    tune:'G-.E.GAc B-A.G--. E-.A.c-e c-AG.F-. G-.E.GAc d-c.A--. c-AF.GA. B--.G-D. E-.G.B-c e-.c.A-. F-A.d-.c B-AG.D-. F-.A.c-e d-.B.G-. c-GE.G-. D---.E-.'},
  {name:'Bamboo express',bpm:123,swing:.11,lead:'wood',key:0,
    chords:'F G C C F G Am Am Dm G Em Am F G C C',
    tune:'F.A.Ac.A G.B.Bd.B c.G.EG.A G--.E.D. F.A.Ac.A G.B.Bd.B e.c.Ac.e c--.A.G. F.A.d-.c B.G.D-.G B.G.E-.B c.A.E-.A F.A.Ac.A G.B.Bd.B c-.G.E-. C---.EG.'},
  {name:'Half past sunset',bpm:104,swing:0,lead:'glass',key:-2,
    chords:'F C G Am F C Dm G F Em Dm Am F G C C',
    tune:'A-.F-. G-.E-. B-d-G- c--A-. A-.F-. G-.E-. F-Ad-c B--G-. c-.A-. B-.G-. A-cd-A c--E-. F-A-c- d-B-G- c--.G- E---..'},
  {name:'Butter and sugar',bpm:114,swing:.13,lead:'felt',key:2,
    chords:'C C F G Em Am Dm G C Am F G Dm G C G',
    tune:'E.G.-c G-.E-. F.A.-c B-AG-. E.G.-B c-.A-. d-cA-F G--.D. E.G.-c e-.c-. c.AG-F G-.D-. F-Ad-c B-G-D- c-G-E- D---..'},
  {name:'A river of lights',bpm:112,swing:.044,lead:'string',key:-3,
    chords:'Am F C G Am F Dm Em C G Am Em Dm G C Am',
    tune:'A-c.e-.c A-G.F-A. G.c.G-E. D--.G-A. A-c.e-.c A-G.F-A. d-c.A-F. E--.G-A. c-.G.c-e d-.G.d-c A.c.A-G. E--.G-A. d-c.A-.F G-A.G-D. E.G.c-G. A---.E-G'}
];
const voicings = {
  C:[48,60,64,67,74], Dm:[50,62,65,69,72], Em:[40,59,64,67,74],
  F:[41,60,65,69,76], G:[43,59,62,67,74], Am:[45,60,64,69,76]
};
const scoreNotes = {C:60,D:62,E:64,F:65,G:67,A:69,B:71,c:72,d:74,e:76,f:77};
for (const song of songbook) {
  song.bars = song.tune.split(' ');
  song.changes = song.chords.split(' ');
}
const music = {step:0, next:0, preview:0, demoStep:0};
function scoreBeat(theme, step, t, thinking, festive, boss) {
  const song = songbook[lv.li], width = song.bars[0].length;
  const bar = Math.floor(step / width) % 16, beat = step % width;
  const s = 30 / song.bpm, chord = voicings[song.changes[bar]], notes = song.bars[bar];
  const note = (n, timbre, vol, duration, pan=0, delay=0, hold=0, attack=.009, cents=0) =>
    instrument(mixer.score, t+delay, noteHz(n+song.key+cents/100), timbre, vol,
      duration, pan, attack, hold, 0, true);
  const soft = thinking && !boss;
  // Double bass, downbeat and a walking fifth. The waltz only has one bass hit.
  if (beat===0 || (beat===4 && width===8 && !soft)) {
    note(chord[0] + (beat ? 7 : 0), 'round', soft ? .064:.105, s*(theme===2?6:3.6), 0, 0, s*.64, .017);
    if (!soft && theme!==2) instrument(mixer.score,t,117,'sine',.078,.21,0,.004,0,56);
  }
  if (soft || theme===2 || theme===3) {
    // A slowly blooming chord leaves room for the tutor.
    if (!beat) for (let i=1;i<=3;i++) {
      note(chord[i]-12,'pipe',soft ? .014:.026,width*s+.44,(i-2)*.51,0,s*width*.66,.16,i*2-4);
    }
    if (beat%2===0 && beat) {
      note(chord[beat/2], 'felt', .043, s*4, -.35);
      if (theme===3 && !soft) note(chord[1+beat/2], 'felt', .031, s*3,.23,.023);
    }
  } else {
    const off = theme===1 ? beat===1 || beat===5 : beat===2 || beat===6;
    if (off) {
      for (let i=1;i<4;i++) note(chord[i]-12,theme===4?'string':'felt',.046,s*1.98,-.42+i*.08,i*.009);
      brush(mixer.score,t,1400,.052,.13,-.22);
    }
    if (beat%2 || beat===2) brush(mixer.score,t,6200,beat===7 ? .035:.024,beat===7 ? .18:.084,.38,.65);
    if (beat===3 || beat===7) note(chord[beat===3?2:1], 'wood', .034,s*1.75,.37,.012);
  }
  // A little inner voice joins in the second phrase, or when a bell rings.
  if (festive || boss || (bar>=8 && !thinking)) {
    if (beat%2===1 || festive) {
      const j = [1,2,3,4,3,2,1,2][beat];
      note(chord[j]+(festive?12:0), festive?'glass':'felt', festive ? .048:.034,s*2.4,.43);
    }
  }
  // The lead breathes between phrases. The cave answers across the stereo field.
  if (!thinking && notes[beat] in scoreNotes) {
    const n = scoreNotes[notes[beat]];
    let len = 1;
    while (notes[beat+len]==='-') len++;
    const flute = song.lead==='pipe', sustain = Math.max(.056, (len-.29)*s);
    const vol = (beat%2 ? .081:.098) * (theme===2 ? .84:1);
    note(n,song.lead,vol, flute?sustain+.34:s*(len+2.3),.08, .007, flute?sustain:.036,flute ? .048:.008);
    if (flute) note(n+12, 'sine',.012,sustain+.17,-.24,.013,sustain,.034,5);
    if (theme===2) {
      note(n,'glass',.033,s*4,-.52,s*1.5);
      note(n,'sine',.019,s*4,.55,s*3);
    }
  }
  return s * (1+(step%2?-1:1)*song.swing) / (festive?1.085:1);
}
function musicTick() {
  if (!actx || actx.state!=='running') return;
  const now = actx.currentTime, demo = state==='paused' && music.preview>now;
  if (!levelOf('music') || (!demo && state!=='play') || !lv || document.hidden) {
    music.next=0; return;
  }
  const quiz = !demo && activeCh?.q && !activeCh.solved;
  const party = !demo && !quiz && (event || player.star>0 || player.bloom>0);
  if (music.next<now) music.next=now+.032;
  while (music.next<now+.17) {
    music.next += scoreBeat(lv.theme,demo?music.demoStep++:music.step++,music.next,
      quiz,party,quiz && activeCh.type==='boss');
  }
}
setInterval(musicTick,55);
// ====================== Bilingual voice director ======================
// Self-hosted packs work on file:// too. Decode only requested clips, not the
// whole soundtrack. One character gets the floor; rewards never cut off a quiz.
const voiceBanks = new Map(), voiceClips = new Map();
let dialogue = null, lastPraise = -1, lastTry = 0;
const voiceBanksFor = lang => lang==='zh'
  ? ['friends','numbers','sums','more','less','missing','voyage','festival']
  : ['friends','numbers','sums','voyage','festival'];
const bankPath = (lang,bank) => (bank==='festival'?'voice-v31/':bank==='voyage'?'voice-v3/':lang==='zh'?'voice-v22/':'voice-v21/')+lang+'-'+bank+'.js';
function bankFor(id,lang=settings.lang) {
  if (id.startsWith('f.')) return 'festival';
  if (id.startsWith('v.')) return 'voyage';
  if (lang==='zh') {
    if (id==='unknown') return 'friends';
    if (/^add\d/.test(id)) return 'more';
    if (/^sub\d/.test(id)) return 'less';
    if (/^to\d/.test(id)) return 'missing';
  }
  if (/^[ams]\d+\./.test(id)) return 'sums';
  if (/^(n\d|add\d|sub\d|plus|minus|total|missing|unknown|forward|back|up\d|down\d)/.test(id)) return 'numbers';
  return 'friends';
}
function loadBank(lang, bank) {
  const name = lang+'-'+bank;
  if (!voiceBanks.has(name)) {
    const loading = new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      const timer=setTimeout(()=>finish(false),12000);
      function finish(ok) {
        clearTimeout(timer); tag.onload=tag.onerror=null; tag.remove();
        if (ok && tag.bank) resolve(tag.bank);
        else { voiceBanks.delete(name); reject(Error('Voice pack unavailable: '+name)); }
      }
      tag.onload=()=>finish(true); tag.onerror=()=>finish(false);
      tag.src=bankPath(lang,bank); document.head.append(tag);
    });
    voiceBanks.set(name,loading);
  }
  return voiceBanks.get(name);
}
function warmVoice(numbers=false) {
  if (!levelOf('voice') || document.hidden) return;
  for (const name of numbers ? voiceBanksFor(settings.lang) : ['friends'])
    loadBank(settings.lang,name).catch(()=>{});
}
async function clipFor(lang,id) {
  const key=lang+':'+id;
  if (voiceClips.has(key)) return voiceClips.get(key);
  const pack=await loadBank(lang,bankFor(id,lang));
  const [ms,data]=pack[id];
  const bytes=Uint8Array.from(atob(data), c=>c.charCodeAt(0));
  const buffer=await actx.decodeAudioData(bytes.buffer);
  // The files are raw, independent LAME streams, without a gapless tag.
  const duration=ms/1000, offset=Math.max(0,Math.min(1105/24000,buffer.duration-duration));
  const clip={buffer,offset,duration};
  if (voiceClips.size>=36) voiceClips.delete(voiceClips.keys().next().value);
  voiceClips.set(key,clip); return clip;
}
function stopVoice() {
  const old=dialogue;
  if (!old) return;
  dialogue=null; hud.classList.remove('speaking');
  clearTimeout(old.timer);
  if (old.utterance) window.speechSynthesis?.cancel();
  if (old.gain) {
    fadeTo(old.gain,0,.006);
    for (const s of old.nodes) s.stop(actx.currentTime+.034);
  }
  duckMusic(false);
}
// Device speech is only a fallback for unavailable audio or a failed download.
function backupVoice(line) {
  if (dialogue!==line) return;
  if (!line.text || !window.speechSynthesis) return stopVoice();
  try {
    const u=new SpeechSynthesisUtterance(line.text), zh=line.lang==='zh';
    line.utterance=u;
    const all=speechSynthesis.getVoices().filter(v=>zh?/^zh[-_](CN|Hans)/i.test(v.lang):/^en[-_]/i.test(v.lang));
    u.lang=zh?'zh-CN':'en-US'; u.volume=levelOf('voice'); u.rate=.94;
    const v=all.find(v=>/natural|neural|premium|enhanced/i.test(v.name)) || all.find(v=>v.localService);
    if (v) u.voice=v;
    u.onend=u.onerror=()=>{if (dialogue===line) {line.utterance=null;stopVoice();}};
    line.timer=setTimeout(()=>{if(dialogue===line)stopVoice();},18000);
    duckMusic(true); speechSynthesis.speak(u);
  } catch {stopVoice();}
}
async function sayLine(ids, text='', priority=1, delay=.055) {
  if (!levelOf('voice') || document.hidden || (priority<3 && dialogue?.priority>priority)) return;
  stopVoice();
  const pal=settings.lang==='zh'?settings.hero:settings.hero%2;
  if (pal && typeof ids==='string' && /^(start\d|good\d|again|streak|bridge|home|perfect|clover|star|hello)$/.test(ids))
    ids='pal'+pal+'.'+ids;
  const line={lang:settings.lang,ids:[].concat(ids),priority,text,nodes:[]};
  dialogue=line;
  if (!actx) return backupVoice(line);
  try {
    let deadline;
    const clips=await Promise.race([
      Promise.all(line.ids.map(id=>clipFor(line.lang,id))),
      new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('Speech timeout')),priority>=3?4000:1900);})
    ]).finally(()=>clearTimeout(deadline));
    if (line!==dialogue) return;
    if (line.lang!==settings.lang || !levelOf('voice') || document.hidden) return stopVoice();
    line.gain=gainTo(mixer.voice);
    let when=actx.currentTime+delay;
    duckMusic(true); hud.classList.add('speaking');
    clips.forEach(({buffer,offset,duration},i)=>{
      const s=actx.createBufferSource(), id=line.ids[i];
      s.buffer=buffer; s.connect(line.gain); line.nodes.push(s);
      // More space between spoken numbers for beginning readers.
      const pace=line.lang==='zh' ? 1 : /^(n\d|[ams]\d+\.|add\d|sub\d|missing|plus|minus|total)/.test(id) ? .965:1;
      s.playbackRate.value=pace;
      s.start(when,offset,duration);
      // Use the natural phrasing of the new recordings. A sequence needs
      // more counting space than the seam between an operand and a clause.
      const join=line.lang==='zh' && /^n\d/.test(id) && /^(add|sub|to)\d/.test(line.ids[i+1]);
      const gap=join ? .025 : /^(try|owl|pattern)/.test(id) ? .14 : /^n/.test(id) ? .08 : .086;
      when+=duration/pace+gap;
    });
    line.nodes.at(-1).onended=()=>{ if (dialogue===line) stopVoice(); };
  } catch { if (line===dialogue) backupVoice(line); }
}
function quizLines(q) {
  if(q.voice) return [(q.festival?'f.':'v.')+q.voice];
  const a=q.tokens[0].v, b=q.tokens[2]?.v, c=q.tokens[4]?.v;
  switch (q.kind) {
    case 'add': case 'sub': {
      const plus=q.kind==='add';
      if ((plus?a+b:a)<=10) return [(plus?'a':'s')+a+'.'+b];
      if (settings.lang==='zh' || b<=20) return ['n'+a,q.kind+b];
      return ['n'+a,plus?'plus':'minus','n'+b,'total'];
    }
    case 'missing':
      if (c<=10) return ['m'+a+'.'+c];
      return settings.lang==='zh'?['n'+a,'to'+c]:['n'+a,'missing','n'+c];
    case 'pattern':
      if (q.tokens[0].t==='sh') return ['shapes'];
      return ['pattern',...q.tokens.filter(t=>t.t!=='op').map(t=>t.t==='n'?'n'+t.v:'unknown')];
    case 'shape':
      if (q.big) return ['sides'];
      return q.target?['count.'+q.target]:['find.'+q.answers[q.correct].s];
  }
}
function clueLine(q) {
  if(q.voice) return (q.festival?'f.':'v.')+q.voice+'Hint';
  if (q.kind==='shape') return q.big?'hintSides':q.target?'hintCount':'hint.'+q.answers[q.correct].s;
  if (q.kind==='pattern') {
    if (q.tokens[0].t==='sh') return 'hintRepeat';
    const values=q.tokens.filter(t=>t.t!=='op').map(t=>t.t==='n'?t.v:q.answers[q.correct].v);
    const step=values[1]-values[0];
    return (step>0?'up':'down')+Math.abs(step);
  }
  if (q.kind==='missing') return 'hintMissing';
  const b=q.tokens[2].v, add=q.kind==='add', multi=q.hint.line.pts.length>2;
  if (b>=10) return multi?(add?'hintTens':'hintBackTens'):(add?'hintUp':'hintDown');
  if (multi) return add?'hintMake':'hintBreak';
  return (add?'forward':'back')+b;
}
function readQuiz(ch, intro=false, withHint=false) {
  if (!ch?.q || ch.solved || ch.wait>0) return;
  const ids=quizLines(ch.q);
  if (intro) ids.unshift('owl');
  if (withHint) ids.push(clueLine(ch.q));
  sayLine(ids,(intro?S().bossIntro+' ':'')+ch.q.say+(withHint?' '+ch.q.hint.text:''),3,intro ? .32:.07);
}
function praiseLine(ch, first, praise) {
  let i=S().praise.indexOf(praise);
  if (i===lastPraise) i=(i+1)%5;
  lastPraise=i;
  const chain=run.results.length>=3 && run.results.slice(-3).every(r=>r.ok) &&
    (run.results.length===3 || !run.results.at(-4).ok);
  const id=!first?'again':chain?'streak':ch.type==='bridge'?'bridge':'good'+i;
  sayLine(id,praise,3,.17);
}
// ====================== game state ======================
let state = 'menu'; // menu | play | paused | done
let lv = null, player = null, cam = { x: 0 }, time = 0;
let particles = [], floaters = [], activeCh = null, lastCP = null, hearts = 3;
let event = null, shake = 0; // event = the rainbow-bell surprise currently running
let menuView = 'title', iris = null, cine = null, flyers = [], hudPop = 0; // screen effects
let run = null; // per-level stats
const session = { playSec: 0 };
const keys = {}; const touch = { left: false, right: false, jump: false };
let jumpQueued = false;

function newPlayer(cp) { return { x: cp.x * T + 8, y: GY * T - 58, w: 30, h: 58, vx: 0, vy: 0, onGround: false, facing: 1, inv: 0, coyote: 0, jumpBuf: 0, squash: 0, glide: GLIDE_T, gliding: false, autoHold: false, combo: 0, star: 0, happy: 0, ride: null, bloom: 0, skid: 0, stride: 0 }; }

function startLevel(li,practice=null) {
  clearControls(); stopSceneAudio(); setMix();
  lv = buildLevel(li,practice); loadArt(lv.scene||WORLDS[lv.theme]);
  if (!practice) { mapChapter=progress.chapter=Math.floor(li/CHAPTER_SIZE); saveProgress(); }
  lastCP = lv.checkpoints[0]; lastCP.on = true;
  player = newPlayer(lastCP);
  cam.x = cam.look = 0; particles = []; floaters = []; activeCh = null; hearts = 3; event = null; shake = 0; music.step = 0;
  cine = null; flyers = []; hudPop = 0; iris = { t: 0, dur: 34, out: false, x: player.x + 15, y: player.y + 20 };
  for (const c of lv.clovers) c.old = !!((progress.clovers[li] || 0) & (1 << c.i));
  run = { li, practice, guide: 0, bouquets: 0, carrots: 0, results: [], done: false, doneT: 0 };
  state = 'play'; hideOverlay(); setHud(true);
  warmVoice(true);
  if (actx) sayLine(practice?'v.practice':li>=CHAPTER_SIZE?'v.p'+settings.hero+'.'+li:'start'+li, practice?S().drillIntro:S().levelNames[li], 1, .22);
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

function burst(x, y, n, colors, spd = 4, size = 6, shape = 'dot') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = Math.random() * spd + 1;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 40 + Math.random() * 30, c: pick(colors), s: size * (0.5 + Math.random()), shape, g: shape === 'puff' ? 0.02 : 0.2 });
  }
}
function floater(text, x, y, color = '#fff', size = 24) { floaters.push({ text, x, y, life: 80, color, size }); }
const dust = (x, y) => burst(x, y, 4, ['#ffffff', '#f3efe8', '#e6dccd'], 1.1, 6, 'puff');
const CARROT_C = ['#ff9800', '#ffb74d', '#7cb342'], PARTY = ['#ffeb3b', '#ff7043', '#66bb6a', '#42a5f5', '#ab47bc', '#ff8fb1'];
function ring(x, y, c = '#ffffff', s = 14) { particles.push({ x, y, vx: 0, vy: 0, life: 22, c, s, shape: 'ring', g: 0 }); }
function gotCarrot(x, y, n = 1) { // world position: a little carrot flies up to the counter
  run.carrots += n; sfx.carrot(); burst(x, y, 5, CARROT_C, 2, 4); ring(x, y, '#ffe0b2', 9);
  if (flyers.length < 14) flyers.push({ x: x - cam.x, y, t: 0 });
}
function firework(x, y) {
  const c = pick(PARTY); ring(x, y, c, 26); sfx.pop(R(0, 7));
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, v = (i % 2 ? 4.6 : 2.6) + Math.random(); particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 40 + Math.random() * 24, c: i % 3 ? c : '#ffffff', s: i % 2 ? 9 : 7, shape: i % 2 ? 'tw' : 'dot', g: 0.05 }); }
}
function stepFx() {
  for (const pt of particles) { pt.x += pt.vx; pt.y += pt.vy; pt.vy += pt.g === undefined ? 0.2 : pt.g; pt.life--; }
  particles = particles.filter(pt => pt.life > 0);
  for (const f of floaters) { f.y -= 0.6; f.life--; }
  floaters = floaters.filter(f => f.life > 0);
  for (const f of flyers) f.t++;
  if (flyers.some(f => f.t >= 22)) { flyers = flyers.filter(f => f.t < 22); hudPop = 10; }
  if (hudPop > 0) hudPop--;
}

function gotClover(c, x, y) {
  c.got = true;
  progress.clovers[lv.li] = (progress.clovers[lv.li] || 0) | (1 << c.i); saveProgress();
  sfx.clover(); floater('🍀 ' + S().cloverGot, x, y - 24, '#c8e6c9'); sayLine('clover',S().cloverGot);
  burst(x, y, 24, ['#66bb6a', '#a5d6a7', '#ffeb3b'], 5, 7, 'star'); ring(x, y, '#c8e6c9', 22);
}
function openCrate(cr, tx, ty) {
  if (cr.used) { sfx.bump(); return; }
  cr.used = true;
  const x = (tx + 0.5) * T, y = ty * T;
  if (cr.kind === 'clover') gotClover(lv.clovers[cr.i], x, y - 10);
  else if (cr.kind === 'star') { // rainbow star: a few seconds of being unstoppable
    player.star = 540; sfx.star(); shake = 6; floater('★ ' + S().starGot, x, y - 26, '#fff59d', 28); sayLine('star',S().starGot);
    burst(x, y, 40, RAINBOW, 7, 8, 'star'); ring(x, y, '#ffffff', 30);
  } else { gotCarrot(x, y - 20, 2); floater('+2 🥕', x, y - 10, '#ffb74d'); }
}

// ---- rainbow bell events: a short surprise that changes the rules for a while ----
function startEvent(b) {
  b.rung = true; b.swing = 60;
  const type = b.type, s = S();
  event = { type, t: 0, dur: type === 'bubbles' ? 1500 : 840, x0: b.x0 * T, x1: b.x1 * T, items: [] };
  if(FESTS[type]) return startFestival(event,b);
  event.hits=0; event.goal=type==='rain'?5:3;
  if(type==='pair') { beginLanterns(event,b); return; }
  const X0 = b.x + 3 * T, X1 = b.x1 * T - T;
  if (type === 'moon' || type === 'bounce') { // carrots high in the sky, only reachable during the event
    const mid = type === 'moon' ? 150 : 210, amp = type === 'moon' ? 90 : 70;
    for (let x = X0, i = 0; x < X1; x += 42, i++) event.items.push({ k: 'c', x, y: mid + Math.sin(i * 0.7) * amp, rest: true });
    if (type === 'bounce') { player.vy = -15; player.onGround = false; player.autoHold = true; player.coyote = 0; }
  } else if (type === 'bubbles') { // skip-counting: pop the numbers in order
    const d = questionTier(), M = numberLimit(), n = d === 1 ? 6 : 8;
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
  sfx.bell(); shake = 8; sayLine(type,s.eventNames[type]+' '+s.eventTips[type],2,.16);
  burst(b.x, b.y, 40, RAINBOW, 7, 7);
}
function endEvent() {
  if(event.type==='dive'){player.vy=clamp(player.vy,-3,4);player.autoHold=false;}
  for (const it of event.items) if (!it.got && !it.popped) burst(it.x, it.y, 3, ['#ffffff', '#ffe082'], 2, 4);
  event = null;
}
function updateEvent(pcx, pcy) {
  const ev = event; ev.t++;
  if(FESTS[ev.type])return stepFestival(ev,pcx,pcy);
  if(ev.type==='pair') return stepLanterns(ev,pcx,pcy);
  if (ev.t % 3 === 0) particles.push({ x: cam.x + Math.random() * VW, y: Math.random() * 320, vx: 0, vy: 0.3, life: 34, c: pick(RAINBOW), s: 5 });
  if (ev.type === 'rain' && ev.t % 7 === 0 && ev.t < ev.dur - 150)
    ev.items.push({ k: 'c', x: clamp(cam.x + 30 + Math.random() * (VW - 60), ev.x0 + 20, ev.x1 + 3 * T), y: -20, vy: 3 + Math.random() * 2, rest: false });
  for (const it of ev.items) {
    if (it.got || it.popped) continue;
    if (it.k === 'c') {
      if (!it.rest) { it.y += it.vy; if (it.y > GY * T - 18) { it.y = GY * T - 18; it.rest = true; } }
      if (Math.abs(it.x - pcx) < 30 && Math.abs(it.y - pcy) < 44) { it.got = true; gotCarrot(it.x, it.y); if(++ev.hits===ev.goal)awardStamp(ev); }
    } else {
      if (it.wob > 0) it.wob--;
      const by = it.y + Math.sin(time * 0.05 + it.i) * 6;
      if (Math.abs(it.x - pcx) < 36 && Math.abs(by - pcy) < 50) {
        if (it.i === ev.next) {
          it.popped = true; ev.next++; ev.idle = 0; run.carrots += 2;
          sfx.pop(it.i); floater(String(it.v), it.x, by - 20, '#b3e5fc', 30); burst(it.x, by, 14, ['#81d4fa', '#e1f5fe', '#ffffff'], 4, 5); ring(it.x, by, '#e1f5fe', 20);
          if (ev.next === ev.seq.length) {
            awardStamp(ev);
            run.carrots += 5; sfx.correct(); shake = 6; sayLine('all',S().bubblesDone,2);
            floater(S().bubblesDone + ' +5 🥕', pcx, pcy - 70, '#ffeb3b', 30); burst(pcx, pcy - 40, 50, RAINBOW, 7, 8, 'conf');
            ev.t = Math.max(ev.t, ev.dur - 100);
          } else sayLine('n'+it.v,String(it.v),2);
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
  if (ch.solved || ch.wait>0 || !ch.q || info.state === 'wrong') { sfx.bump(); return; }
  walkTo = null;
  const first = ch.attempts === 0; ch.attempts++;
  const correct = info.i === ch.q.correct;
  if (first) recordResult(ch.q, correct);
  const bx = (tx + 0.5) * T, by = ty * T;
  if (correct) {
    info.state = 'right'; sfx.correct(); shake = 5; player.happy = 70;
    burst(bx, by, 26, PARTY, 6, 9, 'conf'); burst(bx, by, 14, ['#ffeb3b', '#ffffff'], 5, 8, 'star'); ring(bx, by + T / 2, '#fff59d', 26);
    run.carrots += 3; hudPop = 10; floater('+3 🥕', player.x + 15, player.y - 30, '#ffb74d');
    if (ch.type === 'boss') { // one round won: a star flies at Professor Hoot
      ch.hp--; lv.shots.push({ x: bx, y: by, sx: bx, sy: by, t: 0 });
      const last = ch.hp <= 0, say = last ? S().bossDone : S().bossHit[ch.hp % 2];
      floater(say, bx, by - 10, '#ffeb3b', 28); sayLine('owl'+ch.hp,say,3,.12);
      if (last) { ch.solved = true; ch.solvedT = 0; } else ch.wait = 120;
      return;
    }
    ch.solved = true; ch.solvedT = 0;
    ch.unlock = {x:bx,y:by+T/2};
    const praise = pick(S().praise);
    floater(praise, bx, by - 10, '#ffeb3b', 30); praiseLine(ch,first,praise);
    if (ch.type === 'gate') openWall(ch);
    else ch.bridgeQ = ch.tiles.slice();
  } else {
    info.state = 'wrong'; if (!ch.showHint) ch.hintT = time; ch.showHint = true;
    sfx.wrong();
    floater(S().tryAgain, bx, by - 10, '#e1bee7');
    sayLine(['try'+(lastTry++%3),clueLine(ch.q)],S().tryAgain+' '+ch.q.hint.text,3,.13);
  }
}

function openWall(ch) {
  for (const [gx, gy] of ch.tiles) { lv.grid[gy][gx] = '.'; if (gy % 2 === 0) { burst((gx + 0.5) * T, (gy + 0.5) * T, 3, ['#9a93ad', '#c4bdd6', '#5fc35a'], 3, 9); burst((gx + 0.5) * T, (gy + 0.5) * T, 1, ['#ffffff'], 1, 14, 'puff'); } }
  shake = Math.max(shake, 7);
}
// Professor Hoot: shots in flight, and the pause between two questions
function updateBoss() {
  const o = lv.owl; if (!o) return;
  if (o.hit > 0) o.hit--;
  if (o.hp <= 0) o.out++;
  for (const sh of lv.shots) {
    sh.t++; const u = sh.t / 26;
    sh.x = sh.sx + (o.x - sh.sx) * u; sh.y = sh.sy + (o.y - sh.sy) * u - Math.sin(u * Math.PI) * 90;
    if (sh.t % 2 === 0) particles.push({ x: sh.x, y: sh.y, vx: 0, vy: 0, life: 16, c: '#fff59d', s: 6, shape: 'tw', g: 0 });
    if (sh.t >= 26) {
      sh.done = true; o.hp = o.ch.hp; o.hit = 40; shake = 8; sfx.hoot();
      burst(o.x, o.y, 22, ['#dba066', '#fff1d6', '#b97a45'], 6, 9); burst(o.x, o.y, 12, ['#ffeb3b', '#ffffff'], 6, 9, 'star'); ring(o.x, o.y, '#ffffff', 34);
      for (let i = 0; i < 4; i++) lv.carrots.push({ x: o.x - 120 - i * 62 - Math.random() * 20, y: (GY - 2 - (i % 2)) * T, got: false });
      if (o.hp <= 0) { openWall(o.ch); run.carrots += 10; hudPop = 10; floater('+10 🥕', o.x, o.y - 90, '#ffb74d', 30); sfx.win(); for (let i = 0; i < 4; i++) firework(o.x - 200 + i * 110, 130 + (i % 2) * 60); }
    }
  }
  lv.shots = lv.shots.filter(sh => !sh.done);
  const ch = o.ch;
  if (ch.wait > 0 && --ch.wait === 0) { // next question
    ch.q = questionFor(ch); ch.rounds=0; ch.served=0; ch.attempts = 0; ch.showHint = false; ch.announced = false; ch.panelT = time;
    for (const info of lv.blocks.values()) if (info.ch === ch) info.state = '';
  }
}

function recordResult(q, ok) {
  run.results.push({ label: q.label, answer: q.answerLabel, ok, topic: q.topic });
  const st = progress.stats[q.topic] || (progress.stats[q.topic] = { n: 0, ok: 0 });
  st.n++; if (ok) st.ok++;
  if(settings.difficulty){saveProgress();return;}
  if (ok) { progress.miss = 0; progress.streak++; if (progress.streak >= 3) { progress.diff = Math.min(3, progress.diff + 1); progress.streak = 0; } }
  else { progress.streak = 0; progress.miss++; if (progress.miss >= 2) { progress.diff = Math.max(1, progress.diff - 1); progress.miss = 0; } }
  saveProgress();
}

function hurt(fromX) {
  if (player.inv > 0 || player.star > 0) return;
  hearts--; player.inv = 90; sfx.hurt(); shake = 7;
  player.vx = player.x < fromX ? -6 : 6; player.vy = -7;
  if (hearts <= 0) respawn(true);
}
function respawn(refill) {
  if (refill || hearts <= 0) hearts = 3;
  const cp = lastCP;
  walkTo = null;
  cam.x = clamp(cp.x * T - VW * 0.36, 0, lv.W * T - VW);
  cam.look = 0;
  Object.assign(player, newPlayer(cp), { inv: 60 });
}

function finishLevel() {
  if (run.done) return;
  run.done = true; state = 'done'; setHud(false);
  const n = run.results.length, ok = run.results.filter(r => r.ok).length;
  const acc = n ? ok / n : 1, stars = acc >= 0.9 ? 3 : acc >= 0.6 ? 2 : 1;
  if(!run.practice) {
    progress.stars[run.li] = Math.max(progress.stars[run.li] || 0, stars);
    const field=run.li<CHAPTER_SIZE?'unlocked':'voyage';
    progress[field]=Math.max(progress[field], Math.min(CHAPTER_SIZE,run.li%CHAPTER_SIZE+2));
    saveProgress();
  }
  stopSceneAudio(); setMix(); sfx.win(); sayLine(run.practice?'v.practiced':ok===n?'perfect':'home',run.practice?S().drillDone:S().doneTitle,3,.39);
  showDone(stars, ok, n);
}
// arriving home: the bunny hops to the door, fireworks, then the results card
function updateCine() {
  const c = cine, p = player, gy = GY * T, doorX = (lv.goal.x + 0.5) * T - 20;
  c.t++; p.gliding = false; p.squash *= 0.8; p.happy = 99; shake *= 0.85;
  p.vy += 0.85; p.y += p.vy; p.onGround = false;
  if (p.y + p.h >= gy) { p.y = gy - p.h; p.vy = 0; p.onGround = true; }
  const pcx = p.x + p.w / 2;
  if (c.phase === 0) { // walk to the door while it opens
    lv.goal.open = Math.min(1, (lv.goal.open || 0) + 0.04);
    p.facing = pcx < doorX ? 1 : -1; p.vx = Math.abs(pcx - doorX) > 4 ? 3.4 * p.facing : 0; p.x += p.vx;
    if (p.vx === 0 && p.onGround) { c.phase = 1; c.t = 0; }
  } else if (c.phase === 1) { // three happy hops with fireworks
    p.vx = 0; p.facing = c.t % 40 < 20 ? -1 : 1;
    if (p.onGround && c.t < 80) { p.vy = -9.5; p.onGround = false; p.squash = -1; sfx.jump(); burst(pcx, p.y + p.h, 10, PARTY, 4, 7, 'conf'); }
    if (c.t % 16 === 1) firework(cam.x + 140 + Math.random() * (VW - 280), 80 + Math.random() * 180);
    if (c.t > 100 && p.onGround) { c.phase = 2; c.t = 0; p.facing = 1; }
  } else { // step inside
    c.scale = Math.max(0.55, 1 - c.t / 28 * 0.45); if (c.t > 28) c.hide = true;
    if (c.t % 14 === 1) firework(cam.x + 140 + Math.random() * (VW - 280), 80 + Math.random() * 180);
    if (c.t > 52) { finishLevel(); return; }
  }
  cam.x += (clamp(doorX - VW * 0.5, 0, lv.W * T - VW) - cam.x) * 0.08;
  for (const cp of lv.checkpoints) if (cp.on) cp.t = (cp.t || 0) + 1;
  stepFx();
}

// ====================== update ======================
function update() {
  if (state === 'paused') return;
  time++;
  if (iris && ++iris.t >= iris.dur) iris = null;
  if (state === 'done') { stepFx(); if (lv && run && ++run.doneT < 420 && run.doneT % 45 === 0) firework(cam.x + 120 + Math.random() * (VW - 240), 70 + Math.random() * 160); return; }
  if (state !== 'play') return;
  session.playSec += 1 / 60;
  if (cine) { updateCine(); return; }
  const p = player;
  // moving platforms first, so the bunny standing on one is carried along
  for (const m of lv.movers) {
    m.t++; const u = 0.5 - 0.5 * Math.cos(m.t * m.sp), nx = m.ax + (m.bx - m.ax) * u, ny = m.ay + (m.by - m.ay) * u;
    m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny;
  }
  if (p.ride) { p.x += p.ride.dx; p.y += p.ride.dy; }
  if (run.guide < 430) run.guide++;
  const steer = steerToAnswer(p);
  const left = keys.ArrowLeft || keys.KeyA || touch.left || steer < 0;
  const right = keys.ArrowRight || keys.KeyD || touch.right || steer > 0;
  const held = keys.Space || keys.ArrowUp || keys.KeyW || keys.KeyK || touch.jump;
  const reverse = (left && !right && p.vx > 0) || (right && !left && p.vx < 0);
  if (p.skid > 0) p.skid--;
  if (reverse && p.onGround && Math.abs(p.vx) > 3 && !p.skid) {
    p.skid = 7; dust(p.x + 15, p.y + p.h);
  }
  const acc = p.onGround ? (reverse ? 1.55 : 0.96) : (reverse ? 0.86 : 0.6), MAX = 4.6;
  if (left && !right) { p.vx = Math.max(p.vx - acc, -MAX); p.facing = -1; }
  else if (right && !left) { p.vx = Math.min(p.vx + acc, MAX); p.facing = 1; }
  else { p.vx *= p.onGround ? 0.61 : 0.94; if (Math.abs(p.vx) < 0.1) p.vx = 0; }
  if (jumpQueued) { if(event?.type==='chime')ringDial(event); p.jumpBuf = 8; jumpQueued = false; }
  if (p.jumpBuf > 0) p.jumpBuf--;
  if (p.onGround) p.coyote = 6; else if (p.coyote > 0) p.coyote--;
  if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = -13.2; p.jumpBuf = 0; p.coyote = 0; p.onGround = false; p.squash = -1; sfx.jump(); dust(p.x + p.w / 2, p.y + p.h); }
  const G = event && event.type === 'moon' ? 0.4 : 1;
  p.vy += ((p.vy < 0 && (held || p.autoHold)) ? 0.5 : 0.85) * G;
  if (p.vy >= 0) p.autoHold = false;
  // ear glide: keep holding jump while falling to float down slowly (limited per jump)
  p.gliding = false;
  if (held && !p.onGround && p.coyote === 0 && p.vy > GLIDE_V && p.glide > 0) { p.vy = GLIDE_V; p.glide--; p.gliding = true; }
  if(event?.type==='dive'){
    p.gliding=false;p.autoHold=false;
    p.vy=clamp(p.vy+(held?-1.12:-.56),-4.15,3.2);
    if(p.y<125)p.vy=Math.max(p.vy,.55);
    if(time%8===0)particles.push({x:p.x+10,y:p.y+12,vx:-.5,vy:-1.35,g:0,life:45,c:'#dcffff',s:3,shape:'puff'});
  }
  if (p.vy > 13) p.vy = 13;
  p.x += p.vx; if (collideX(p)) p.vx = 0;
  const wasAir = !p.onGround, impact = p.vy;
  p.y += p.vy; p.onGround = false;
  const hit = collideY(p);
  if (hit) onBump(hit.tx, hit.ty);
  p.ride = null;
  if (p.vy >= 0) for (const m of lv.movers) { // one-way platforms: land on top only
    const feet = p.y + p.h;
    if (p.x + p.w > m.x + 3 && p.x < m.x + m.w - 3 && feet >= m.y && feet - p.vy <= m.y + 7) { p.y = m.y - p.h; p.vy = 0; p.onGround = true; p.ride = m; break; }
  }
  if (p.onGround) {
    p.glide = GLIDE_T; p.combo = 0;
    p.stride += Math.abs(p.vx) * 0.085;
    if (Math.abs(p.vx) > 4 && time % 8 === 0)
      particles.push({ x: p.x + 15 - p.facing * 10, y: p.y + p.h - 2, vx: -p.vx * 0.28, vy: -0.7, life: 17, c: '#fff6d3', s: 6, shape: 'puff', g: 0 });
    if (wasAir) {
      p.landed=time;
      p.squash = clamp(impact / 11, 0.26, 1);
      if (impact > 3) { dust(p.x + p.w / 2, p.y + p.h); sfx.land(impact); }
      if (event && event.type === 'bounce') { p.vy = -15; p.onGround = false; p.autoHold = true; p.coyote = 0; p.squash = -1; sfx.boing(); }
    }
  }
  p.squash *= 0.8; shake *= 0.85;
  if (p.inv > 0) p.inv--;
  if (p.happy > 0) p.happy--;
  if (p.star > 0) { // rainbow star trail
    p.star--;
    if (time % 2 === 0) particles.push({ x: p.x + p.w / 2 - p.facing * 10 + (Math.random() - 0.5) * 14, y: p.y + 14 + Math.random() * 34, vx: -p.vx * 0.2, vy: -0.4, life: 26, c: RAINBOW[(time >> 1) % 6], s: 8, shape: time % 4 ? 'dot' : 'tw', g: 0 });
    if (p.star === 90) tone(330, 0.3, 'triangle', 0.06, 220);
  }

  // fell
  if (p.y > ROWS * T + 60) {
    const inPit = activeCh && activeCh.type === 'bridge' && !activeCh.solved;
    if (inPit) { floater(S().fellHint, lastCP.x * T + 40, GY * T - 120, '#fff'); sayLine('fell',S().fellHint,2); }
    else { hearts--; sfx.hurt(); }
    respawn(false);
  }

  // checkpoints
  for (const cp of lv.checkpoints) {
    if (cp.on) cp.t = (cp.t || 0) + 1;
    else if (p.x > cp.x * T) { cp.on = true; cp.t = 0; lastCP = cp; sfx.flag(); burst((cp.x + 0.5) * T, GY * T - 64, 14, ['#ffd23f', '#ffeb3b', '#ffffff'], 4, 7, 'star'); ring((cp.x + 0.5) * T, GY * T - 64, '#fff59d', 20); }
  }

  // carrots
  const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
  updateTrails(pcx, pcy);
  for (const c of lv.carrots) if (!c.got) {
    if (p.bloom && Math.hypot(c.x - pcx, c.y - pcy) < 178) {
      c.x += (pcx - c.x) * 0.18; c.y += (pcy - c.y) * 0.18;
    }
    if (Math.abs(c.x - pcx) < 28 && Math.abs(c.y - pcy) < 38) {
      c.got = true; gotCarrot(c.x, c.y);
    }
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
      burst(f.x, fy, 12, ['#ffffff', '#fff9c4'], 3, 6, 'puff'); burst(f.x, fy, 6, ['#ffffff'], 3, 5, 'tw');
    }
  }
  // rainbow bell
  if (lv.bell) {
    if (lv.bell.swing > 0) lv.bell.swing--;
    if (!lv.bell.rung && Math.abs(lv.bell.x - pcx) < 36 && Math.abs(lv.bell.y - pcy) < 54) startEvent(lv.bell);
  }
  if (event) updateEvent(pcx, pcy);
  updateBoss();

  // enemies
  for (const en of lv.enemies) {
    if (en.dead) { en.deadT++; continue; }
    if (Math.abs(en.x - p.x) > VW) continue;
    if (en.kind === 'fly') { // hovers up and down, drifting to and fro
      en.t++; en.x += en.vx; if (Math.abs(en.x - en.x0) > 2.2 * T) en.vx = -en.vx;
      en.y = en.y0 + Math.sin(en.t * 0.04) * 42;
    } else {
      en.vy = Math.min(en.vy + 0.85, 13);
      if (en.kind === 'hop') { // sits, then hops forward
        if (en.onGround) {
          if (++en.t >= 70) {
            const dir = Math.sign(en.vx) || -1, ax = Math.floor((en.x + en.w / 2 + dir * 76) / T), fy = en.y + en.h;
            if (!solid(ax, Math.floor((fy + 4) / T)) || solid(ax, Math.floor((fy - 4) / T))) en.vx = -en.vx; // no ground or a wall ahead: turn round
            en.vy = -10.5; en.t = 0;
          }
        } else { const vx = en.vx; en.vx = vx * 1.5; en.x += en.vx; if (collideX(en)) en.vx = -vx; else en.vx = vx; }
      } else { en.x += en.vx; if (collideX(en)) en.vx = -en.vx; }
      en.y += en.vy; en.onGround = false; collideY(en);
      if (en.onGround && en.kind !== 'hop') {
        const fx = en.vx > 0 ? en.x + en.w + 2 : en.x - 2;
        if (!solid(Math.floor(fx / T), Math.floor((en.y + en.h + 2) / T))) en.vx = -en.vx;
      }
    }
    if (en.y > ROWS * T + 60) en.dead = true;
    if (overlap(p, en)) {
      if (p.star > 0) { // rainbow star: critters just bounce away
        en.dead = true; en.zap = true; sfx.stomp(); gotCarrot(en.x + en.w / 2, en.y, 2);
        burst(en.x + en.w / 2, en.y + en.h / 2, 12, RAINBOW, 5, 8, 'star'); floater('+2 🥕', en.x + 19, en.y - 10, '#ffb74d');
      } else if (p.vy > 0 && p.y + p.h - en.y < 24) {
        en.dead = true; p.vy = en.kind === 'fly' ? -14.5 : held ? -11 : -8; if (en.kind === 'fly') p.autoHold = true; sfx.stomp();
        burst(en.x + en.w / 2, en.y + en.h / 2, 10, ['#ffeb3b', '#ffffff'], 4, 8, 'star'); burst(en.x + en.w / 2, en.y + en.h, 4, ['#ffffff'], 1.5, 10, 'puff');
        p.combo++; p.glide = GLIDE_T; shake = 3;
        const gain = Math.min(p.combo, 5); gotCarrot(en.x + en.w / 2, en.y, gain); floater('+' + gain + ' 🥕', en.x + 19, en.y - 10, '#ffb74d');
        if (p.combo > 1) chime(69+Math.min(16,p.combo*2),.05,.065,.29);
      } else hurt(en.x + en.w / 2);
    }
  }

  // challenges
  activeCh = null;
  for (const ch of lv.challenges) {
    if (!ch.q && ch.x0 * T < cam.x + VW + 60) ch.q = questionFor(ch);
    if (pcx >= ch.x0 * T && pcx <= (ch.x1 + 1) * T) {
      activeCh = ch;
      if (!ch.announced && ch.q && !(ch.wait > 0)) {
        ch.announced = true; if (ch.panelT === undefined) ch.panelT = time;
        if (ch.type === 'boss' && !ch.intro) { ch.intro = true; readQuiz(ch,true); sfx.hoot(); }
        else readQuiz(ch);
      }
    }
    if (ch.solved) ch.solvedT++;
    if (ch.bridgeQ && ch.bridgeQ.length && time % 4 === 0) {
      const [bx, by] = ch.bridgeQ.shift(); lv.grid[by][bx] = 'B';
      burst((bx + 0.5) * T, by * T, 4, ['#ffffff', '#ffe082'], 2, 6, 'tw'); sfx.bridge(ch.tiles.length - ch.bridgeQ.length - 1);
    }
  }
  for (const [k, v] of lv.bumps) { if (v <= 1) lv.bumps.delete(k); else lv.bumps.set(k, v - 1); }

  // goal
  if (lv.goal && pcx > (lv.goal.x - 2.5) * T) { cine = { t: 0, phase: 0 }; event = null; p.star = 0; p.inv = 0; }

  // camera
  // Keep the choices still while the child reads or lines up a jump.
  run.explored=Math.max(run.explored||0,clamp(pcx/(lv.goal.x*T),0,1));
  const quiz = activeCh && !activeCh.solved && pcx < (activeCh.x0 + 9) * T;
  cam.look += (p.vx * 10 - cam.look) * 0.065;
  const target = quiz ? (activeCh.x0 + (activeCh.type === 'boss' ? 5.2 : 3.5)) * T - VW / 2
                      : pcx - VW * 0.425 + cam.look;
  cam.x += (target - cam.x) * (quiz ? 0.105 : 0.15);
  cam.x = clamp(cam.x, 0, lv.W * T - VW);

  stepFx();
}
// A pointer selects a destination, never a result. Normal head collisions grade the jump.
let walkTo = null;
function steerToAnswer(p) {
  const goal = walkTo;
  if (!goal) return 0;
  if (goal.ch !== activeCh || goal.ch.solved || goal.ch.wait > 0 || --goal.ttl <= 0 ||
      p.y + p.h > GY * T + 1 || jumpQueued ||
      keys.ArrowLeft || keys.KeyA || keys.ArrowRight || keys.KeyD || touch.left || touch.right) {
    walkTo = null; return 0;
  }
  // If perched on an answer, step into a 48px gap first. Brake before crossing it.
  const middle = (goal.ch.x0 + (goal.ch.type === 'boss' ? 4.5 : 3.5)) * T;
  const cx = p.x + p.w/2;
  if (p.y < 7*T-1) {
    if (!goal.gap) goal.gap = middle + (cx < middle ? -T : T);
    const offset = goal.gap - cx;
    if (Math.abs(offset)>4) return Math.sign(offset);
    p.vx = 0; return 0;
  }
  const dx = goal.x - cx;
  if (Math.abs(dx) > 5) return Math.sign(dx);
  p.vx = 0;
  if (p.onGround) { jumpQueued = true; walkTo = null; }
  return 0;
}

function updateTrails(x, y) {
  if (player.bloom > 0) player.bloom--;
  for (const trail of lv.trails) {
    if (trail.count === 5 || (trail.bridge && trail.bridge.bridgeQ?.length !== 0)) continue;
    // Let a long glide finish the arc just as a short jump does.
    const last = trail.flowers[4];
    if (!trail.bridge && trail.count === 4 && !last.hit &&
        Math.abs(last.x-x)<95 && y < GY*T && Math.abs(last.y-y)<210) {
      last.x += (x-last.x)*0.16;
      last.y += (y-last.y)*0.16;
    }
    for (const f of trail.flowers) {
      if (f.hit || Math.abs(f.x - x) > 33 || Math.abs(f.y - y) > 49) continue;
      f.hit = true; sfx.petal(trail.count++);
      ring(f.x, f.y, '#fff7bf', 13);
      burst(f.x, f.y, 9, ['#fffef8','#ffe368','#ff8fa7'], 2.5, 7, 'tw');
      if (trail.count === 5) {
        player.happy = 45; player.bloom = 420;
        run.bouquets++; run.carrots += 5; hudPop = 10;
        ring(x, y, '#ffda6b', 35);
        for (let i = 0; i < 24; i++) {
          const a = i * Math.PI / 12;
          particles.push({ x, y, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5 - 1,
            life: 52, c: PARTY[i % PARTY.length], s: 9, shape: 'tw', g: 0.04 });
        }
        floater(S().bloom + '  +5', x, y - 70, '#ffea79', 27);
        sfx.clover();
      }
    }
  }
}
// Optional bell challenge. The numbers stay in the world so the child
// can touch a lantern with a jump or select it directly with a finger.
function beginLanterns(ev,b) {
  Object.assign(ev,{dur:2100,round:0,seeds:shuffle([1,2,3,4,5,6,7,8,9]),anchor:b.x+4*T});
  lanternRound(ev);
  sfx.bell(); sayLine('v.pair',S().eventTips.pair,2,.16);
  burst(b.x,b.y,35,RAINBOW,5,6);
}
function lanternRound(ev) {
  const goal=10-ev.seeds[ev.round];
  const others=shuffle([1,2,3,4,5,6,7,8,9].filter(n=>n!==goal));
  ev.items=shuffle([goal,others[0],others[1]]).map((v,i)=>({
    x:ev.anchor+i*3*T,y:328,v,i,wob:0,inside:false
  }));
  ev.delay=0;ev.chosen=null;
}
const lanternY=it=>it.y+5*Math.sin(time*.06+it.i);
function selectLantern(ev,it) {
  if(ev.delay || it.wob || ev.round>=3) return;
  if(it.v+ev.seeds[ev.round]!==10) {
    it.wob=27; sfx.bump();
    floater(ev.seeds[ev.round]+' + '+it.v+' = '+(ev.seeds[ev.round]+it.v),it.x,it.y-57,'#fffac2');
    return;
  }
  ev.chosen=it; ev.round++; ev.delay=52;
  gotCarrot(it.x,it.y,2); ring(it.x,it.y,'#fff496',29); sfx.pop(ev.round+2);
  burst(it.x,it.y,17,['#ffb11b','#fffcd5','#ffe168'],4,6,'star');
  if(ev.round===3) {
    awardStamp(ev);
    ev.delay=118; run.carrots+=5; sfx.correct(); firework(it.x,it.y-75);
    sayLine('v.lit',settings.lang==='zh'?'三盏灯都亮啦！':'All three lanterns are shining!',2,.1);
  }
}
function stepLanterns(ev,x,y) {
  if(x>ev.x1 || x<ev.x0-T || ev.t>=ev.dur) return endEvent();
  if(ev.delay) {
    if(!--ev.delay) {
      if(ev.round===3) return endEvent();
      lanternRound(ev);
      for(const it of ev.items) it.inside=Math.abs(it.x-x)<46 && Math.abs(lanternY(it)-y)<66;
    }
    return;
  }
  for(const it of ev.items){
    if(it.wob) it.wob--;
    const touching=Math.abs(it.x-x)<42 && Math.abs(lanternY(it)-y)<56;
    if(touching&&!it.inside) selectLantern(ev,it);
    it.inside=touching;
  }
}
function extraTarget(e){
  if(state!=='play'||cine) return null;
  const rect=canvas.getBoundingClientRect();
  const x=(e.clientX-rect.left)*VW/rect.width,y=(e.clientY-rect.top)*VH/rect.height;
  if(activeCh?.q?.voice && !activeCh.solved && !activeCh.wait && !activeCh.showHint &&
      Math.abs(x-749)<48 && Math.abs(y-88)<24) return ()=>{
    activeCh.hintT=time; activeCh.showHint=true;
    sayLine(clueLine(activeCh.q),activeCh.q.hint.text,3);
  };
  const ch=activeCh;
  if(ch?.q?.voice==='share' && !ch.solved && !ch.wait && !ch.showHint &&
      Math.abs(x-512)<(y>=232?215:60*ch.q.model.count+10) && y>=148 && y<=268) return ()=>{
    const m=ch.q.model;
    ch.rounds=((ch.rounds||0)+1)%(m.each+1);
    ch.served=time; sfx.pop(ch.rounds);
  };
  if(['later','earlier','elapsed','shadow','corners','hops','plates'].includes(ch?.q?.voice) && !ch.solved && !ch.wait && !ch.showHint &&
      x>=301 && x<=723 && y>=115 && y<268) return ()=>{
    ch.hintT=time; ch.showHint=true; sayLine(clueLine(ch.q),ch.q.hint.text,3);
  };
  if(event&&FESTS[event.type])return festivalTap(event,x,y);
  if(event?.type!=='pair'||event.delay) return null;
  const hit=event.items.find(it=>Math.abs(it.x-cam.x-x)<47 && Math.abs(lanternY(it)-y)<54);
  return hit?()=>selectLantern(event,hit):null;
}
// The safe bell stretches are optional. Stamps survive a return to the map.
const FESTS={
  echo:['星星八音盒','Star music box','记住闪光顺序，再点星星或跳起来碰','Watch the lights, then tap or jump to play'],
  dive:['珍珠潜水湾','Pearl lagoon','按住跳跃上浮，松开下潜，收集珍珠','Hold jump to rise, release to dive for pearls'],
  express:['竹林快车','Bamboo express','跳起来接住飞来的金车票','Jump to grab the golden tickets'],
  chime:['钟楼报时','Chime time','指针进金色区域时，点钟面或按跳跃','Tap the clock or jump in the golden zone'],
  cake:['草莓千层塔','Berry cake','左右移动，用蛋糕接住草莓','Move to catch strawberries on your cake']
};
const stampCount=()=>LEVELS.filter((_,i)=>progress.seals&(1<<i)).length;
function awardStamp(ev){
  if(ev.won) return;
  ev.won=true;run.seal=true;player.happy=62;
  const fresh=!(progress.seals&(1<<lv.li));
  progress.seals|=1<<lv.li;saveProgress();
  const zh=settings.lang==='zh';
  const msg=fresh?(zh?'旅行印章':'Travel stamp'):(zh?'再次挑战成功':'Encore!');
  floater('★ '+msg,player.x+15,player.y-82,'#ffeb73',26);
  burst(player.x+15,player.y-54,38,['#fff38c','#ff8c49','#fff'],6,6,'star');
  if(ev.type!=='pair'&&ev.type!=='bubbles'){
    run.carrots+=5;sfx.clover();if(fresh)sayLine('f.seal',msg,2,.26);
  }
}
function festivalHit(ev,x,y){
  ev.hits++;gotCarrot(x,y);ring(x,y,'#fff7ba',26);sfx.petal((ev.hits-1)%5);
  if(ev.hits===ev.goal){awardStamp(ev);ev.close=ev.t+130;}
}
function startFestival(ev,b){
  Object.assign(ev,{anchor:b.x,hits:0,goal:3,dur:1650,flash:-1,litUntil:0,beat:0,dir:1});
  if(ev.type==='echo'){
    ev.notes=shuffle([0,1,2]);ev.playAt=42;
    for(let i=0;i<3;i++)ev.items.push({i,x:b.x+(3.5+i*3)*T,y:332});
  }
  if(ev.type==='chime'){ev.goal=2;ev.dial=0;ev.last=-100;}
  if(ev.type==='dive'){
    ev.goal=6;
    for(let i=0;i<18;i++)ev.items.push({i,x:b.x+96+i*49,y:317+95*Math.sin(i*.55+1.2)});
  }
  if(ev.type==='express')ev.goal=4;
  if(ev.type==='cake')ev.goal=4;
  sfx.bell();sayLine('f.'+ev.type,FESTS[ev.type][settings.lang==='zh'?2:3],2,.18);
  burst(b.x,b.y,39,RAINBOW,6);
}
const echoReady=ev=>ev.t>=ev.playAt+96;
function playStar(ev,i){
  if(ev.won||!echoReady(ev))return;
  if(ev.notes[ev.hits]!==i){
    ev.playAt=ev.t+18;ev.hits=0;ev.flash=-1;sfx.bump();return;
  }
  ev.flash=i;ev.litUntil=ev.t+16;
  chime([69,76,81][i],0,.14,.66);
  festivalHit(ev,ev.items[i].x,ev.items[i].y);
}
function ringDial(ev){
  if(ev.won||ev.t-ev.last<24)return;
  ev.last=ev.t;
  if(Math.abs(ev.dial)<=.65){
    festivalHit(ev,player.x+15,player.y-35);sfx.bell();ev.dial=-Math.PI;
  }else sfx.bump();
}
function festivalTap(ev,x,y){
  if(ev.type==='chime'&&Math.hypot(x-512,y-293)<116)return ()=>ringDial(ev);
  if(ev.type==='echo'){
    const it=ev.items.find(o=>Math.abs(o.x-x-cam.x)<55&&Math.abs(o.y-y)<60);
    if(it)return ()=>playStar(ev,it.i);
  }
  return null;
}
function stepFestival(ev,x,y){
  if(x>ev.x1+24||x<ev.x0-T||ev.t>=(ev.close||ev.dur))return endEvent();
  if(ev.won)return;
  if(ev.type==='echo'){
    const dt=ev.t-ev.playAt;
    if(dt>=0&&dt<96&&dt%32===0){
      ev.flash=ev.notes[dt/32];ev.litUntil=ev.t+22;
      chime([69,76,81][ev.flash],0,.155,.74);
    }
    if(echoReady(ev)&&!ev.hits&&dt>320)ev.playAt=ev.t+4;
    for(const it of ev.items){
      const hit=Math.abs(it.x-x)<44&&Math.abs(it.y-y)<52;
      if(hit&&!it.inside)playStar(ev,it.i);it.inside=hit;
    }
    return;
  }
  if(ev.type==='chime'){
    ev.dial+=.036;if(ev.dial>Math.PI)ev.dial-=TAU;
    if(ev.t%44===0)tone(690,.08,'wood',.038);
    return;
  }
  const cake=ev.type==='cake',train=ev.type==='express';
  if(cake&&ev.t%43===1) {
    const dx=[0,110,-95,40,-75,0][Math.floor(ev.t/43)%6];
    ev.items.push({x:clamp(x+dx,ev.x0+48,ev.x1-48),y:115,vy:2.9});
  }
  if(train&&ev.t%46===1) {
    ev.items.push({x:x+520,y:324+Math.sin(ev.t*.05)*35,vx:-4.1});
    tone(191,.091,'wood',.039,132);
  }
  for(const it of ev.items){
    if(it.got||ev.won)continue;
    if(cake)it.y+=it.vy;
    if(train)it.x+=it.vx;
    const hit=cake?Math.abs(it.x-x)<58&&Math.abs(it.y-(player.y-45))<19:
      Math.abs(it.x-x)<37&&Math.abs(it.y-y)<46;
    if(hit){it.got=true;festivalHit(ev,it.x,it.y);}
  }
  ev.items=ev.items.filter(it=>!it.got&&it.y<501&&(!train||it.x>cam.x-100));
}
function drawFestival(ev){
  if(ev.type==='cake'){
    const cx=player.x+15,cy=player.y-43;
    paper(cx-54,cy+28,108,7,3,'#fff5ec','#875287');
    paper(cx-47,cy,94,29,8,'#ffaf6a','#ad4534');
    paper(cx-45,cy+13,90,6,3,'#fff6d4');
    for(let i=-4;i<=4;i++)ell(cx+i*10,cy+5,6,7,'#fff6ed');
    for(let i=0;i<ev.hits;i++)berry(cx-32+i*21,cy-3,.68);
  }
  for(const it of ev.items){
    ctx.save();ctx.translate(it.x,it.y);
    if(ev.type==='echo'){
      const lit=(ev.flash===it.i&&ev.t<ev.litUntil)||ev.notes.slice(0,ev.hits).includes(it.i);
      const base=['#ff6c8f','#48b9ff','#9f7bff'][it.i];
      if(lit){glow(0,0,95,'#ffe859',.98);ctx.scale(1.2,1.2);}
      starPath(0,0,49,5,.64);ctx.fillStyle=lg(0,-36,0,39,'#fffddd',lit?'#ffbf16':base);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();
      cardText(it.i+1,0,2,28);
    }else if(ev.type==='dive'){
      glow(0,0,24,'#7af9ff',.8);ell(0,0,14,14,rg(-5,-6,1,20,'#fff','#f4e5ff','#888ceb'),'#fff',2);twinkle(8,-9,6,'#fff');
    }else if(ev.type==='express'){
      ctx.rotate(.19*Math.sin(time*.09+it.y));paper(-31,-17,62,34,6,'#ffe272','#ad530a',3);
      paper(-26,-13,52,26,4,'#ffcb2e','#fff6bf');ctx.fillStyle='#b36019';starPath(0,0,11);ctx.fill();
      for(const i of [-20,20])for(let j=-8;j<=8;j+=5)ell(i,j,1,1,'#b36019');
    }else if(ev.type==='cake')berry(0,0,1.12);
    ctx.restore();
  }
}
function festivalUI(ev){
  const zh=settings.lang==='zh',data=FESTS[ev.type];
  ctx.save();
  const x=512;
  paper(263,68,498,93,29,lg(0,68,0,158,'#324c8a','#23204e'),'#fff5ca',3);
  const title=ev.won?(zh?'旅行印章到手！':'Stamp collected!'):data[zh?0:1];
  cardText(title+'   '+ev.hits+' / '+ev.goal,x,96,24,'#ffe782');
  let tip=data[zh?2:3];
  if(ev.type==='echo'&&!ev.won&&echoReady(ev))tip=zh?'轮到你啦！照刚才的顺序弹一遍':'Your turn! Play the same sequence';
  cardText(ev.won?'+5  ★':tip,x,131,19,'#fff',463);
  if(ev.type==='chime'){
    ctx.translate(512,293);
    ell(0,0,104,104,lg(0,-100,0,100,'#301e63','#134b86'),'#fff3bc',6);
    ctx.lineWidth=19;ctx.beginPath();ctx.arc(0,0,83,-Math.PI/2-.65,-Math.PI/2+.65);
    ctx.strokeStyle='#ffcd3a';ctx.stroke();
    for(let i=0;i<12;i++)ell(83*Math.sin(TAU*i/12),-83*Math.cos(TAU*i/12),4,4,'#fff');
    ctx.save();ctx.rotate(ev.dial);paper(-5,-90,10,99,5,'#fff','#9e513b',2);ctx.restore();
    ell(0,0,16,16,'#ffab35','#fff',3);
    if(Math.abs(ev.dial)<.65)glow(0,-80,56,'#fff37c',.85);
  }
  ctx.restore();
}
// ====================== drawing: core helpers ======================
const TAU = Math.PI * 2;
const INK = '#4a342a';
// small seeded random generator, so scenery looks the same every time
function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const _hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
function mix(a, b, t) { const A = _hex(a), B = _hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const lighten = (c, t) => mix(c, '#ffffff', t), darken = (c, t) => mix(c, '#1c1235', t);
const rgba = (c, a) => { const [r, g, b] = _hex(c); return `rgba(${r},${g},${b},${a})`; };
function _stops(g, stops) { stops.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(stops.length > 1 ? i / (stops.length - 1) : 0, s)); return g; }
const lg = (x0, y0, x1, y1, ...stops) => _stops(ctx.createLinearGradient(x0, y0, x1, y1), stops);
const rg = (x, y, r0, r1, ...stops) => _stops(ctx.createRadialGradient(x, y, r0, x, y, r1), stops);

// Sprite cache: anything expensive (gradients, glows, scenery) is drawn once into an offscreen canvas.
const sprites = new Map();
function sprite(key, w, h, draw, scale) {
  let s = sprites.get(key);
  if (!s) {
    const k = scale || RES, c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k));
    const g = c.getContext('2d'); g.scale(k, k);
    const prev = ctx; ctx = g; try { draw(w, h); } finally { ctx = prev; }
    s = { c, w, h }; sprites.set(key, s);
  }
  return s;
}
const blit = (s, x, y) => ctx.drawImage(s.c, x, y, s.w, s.h);
function dropSprites(prefix) { for (const k of [...sprites.keys()]) if (!prefix || k.startsWith(prefix)) sprites.delete(k); }

function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// rounded rect with a radius per corner: tl, tr, br, bl
function rr4(x, y, w, h, tl, tr, br, bl) {
  ctx.beginPath(); ctx.moveTo(x + tl, y); ctx.lineTo(x + w - tr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br); ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl); ctx.quadraticCurveTo(x, y, x + tl, y); ctx.closePath();
}
function ell(x, y, rx, ry, fill, stroke, lw = 2.5) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function poly(cx, cy, r, n, rot) {
  for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath();
}
function starPath(cx, cy, r, pts = 5, inner = 0.47, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) { const a = rot + i * Math.PI / pts, rad = i % 2 ? r * inner : r; const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath();
}
function heartPath(x, y, r) {
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.6, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
}
// soft four-point twinkle
function twinkle(x, y, r, color = '#ffffff', a = 1) {
  if (a <= 0 || r <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); ctx.restore();
}
function glow(x, y, r, color, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = rg(x, y, 0, r, [0, rgba(color, 0.9)], [0.4, rgba(color, 0.35)], [1, rgba(color, 0)]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

function drawShape(s, cx, cy, r, color) {
  ctx.save(); ctx.beginPath();
  switch (s) {
    case 'circle': ctx.arc(cx, cy, r, 0, TAU); break;
    case 'triangle': poly(cx, cy + r * 0.18, r * 1.12, 3, -Math.PI / 2); break;
    case 'square': ctx.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7); break;
    case 'rectangle': ctx.rect(cx - r * 1.1, cy - r * 0.6, r * 2.2, r * 1.2); break;
    case 'pentagon': poly(cx, cy + r * 0.06, r, 5, -Math.PI / 2); break;
    case 'hexagon': poly(cx, cy, r, 6, 0); break;
    case 'diamond': ctx.moveTo(cx, cy - r * 1.05); ctx.lineTo(cx + r * 0.72, cy); ctx.lineTo(cx, cy + r * 1.05); ctx.lineTo(cx - r * 0.72, cy); ctx.closePath(); break;
    case 'star': starPath(cx, cy, r * 1.08); break;
    case 'heart': heartPath(cx, cy, r); break;
  }
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.12); ctx.strokeStyle = 'rgba(60,40,36,.6)'; ctx.lineJoin = 'round'; ctx.stroke();
  // a soft highlight so flat shapes read as shiny stickers (kept inside the outline, the shape itself is unchanged)
  if (r >= 9) { ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 0.55, r * 0.75, r * 0.4, -0.5, 0, TAU); ctx.fill(); }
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
// outlined text, used for floaters and titles
function outText(text, x, y, fill, stroke = 'rgba(62,39,35,.85)', lw = 5) {
  ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y);
}
// ====================== drawing: themes & backgrounds ======================
// Each theme = sky + three pre-rendered parallax strips + a few live touches (clouds, fireflies, stars).
const THEMES = [
  { name: 'meadow', style: 'turf', soil: '#b9793f', grass: '#62c94b', plat: '#c98d4e', foe: '#9a6fdc', mote: '#ffffff', ui: '#4aa8f0' },
  { name: 'forest', style: 'turf', soil: '#8a5c3a', grass: '#35b56a', plat: '#a8713f', foe: '#ff8a4c', mote: '#eaff8a', ui: '#3fb48c' },
  { name: 'cave', style: 'rock', soil: '#5c4d9c', grass: '#6fe8c8', plat: '#7463b8', foe: '#3fd0c4', mote: '#8af4ff', ui: '#6a58b8' },
  { name: 'sky', style: 'cloud', soil: '#eef1ff', grass: '#ffffff', plat: '#ffffff', foe: '#ff8fbd', mote: '#fff6b0', ui: '#ff9ec7' },
  { name: 'tower', style: 'brick', soil: '#857ba8', grass: '#84cc6a', plat: '#9a90bd', foe: '#6f8ee8', mote: '#ffd98a', ui: '#6c5cc4' },
];
const BG_W = 1536;
const bgScale = () => Math.min(RES, 1.5);
function strip(key, y, draw) { // tileable strip that starts at screen row y; draw() uses screen coordinates
  return sprite(key, BG_W, VH - y, () => { for (const dx of [-BG_W, 0, BG_W]) { ctx.save(); ctx.translate(dx, -y); draw(); ctx.restore(); } }, bgScale());
}
function blitStrip(s, y, par, camX) {
  let x = -((((camX * par) % BG_W) + BG_W) % BG_W); x = Math.round(x * 2) / 2;
  for (; x < VW; x += BG_W) ctx.drawImage(s.c, x, y, BG_W, s.h);
}
// a smooth skyline that repeats exactly every BG_W pixels
function ridge(seed, base, amp, ks = [1, 2, 3, 5]) {
  const r = rng(seed), ph = ks.map(() => r() * TAU), am = ks.map((k, i) => (0.5 + r() * 0.5) / (i + 1)), tot = am.reduce((a, b) => a + b, 0);
  return x => { let v = 0; for (let i = 0; i < ks.length; i++) v += Math.sin(x / BG_W * TAU * ks[i] + ph[i]) * am[i]; return base - v / tot * amp; };
}
function fillRidge(f, fill, bottom = VH + 4) {
  ctx.beginPath(); ctx.moveTo(-12, bottom); for (let x = -12; x <= BG_W + 12; x += 6) ctx.lineTo(x, f(x)); ctx.lineTo(BG_W + 12, bottom); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
const spread = (r, n, jitter = 0.7) => Array.from({ length: n }, (_, i) => (i + 0.5 + (r() - 0.5) * jitter) * BG_W / n);

// ---- scenery props (no outlines: the background stays soft so the game pieces pop) ----
function pTree(x, y, s, leaf, trunk) {
  ctx.fillStyle = trunk; rr(x - 5 * s, y - 34 * s, 10 * s, 38 * s, 4 * s); ctx.fill();
  const hi = lighten(leaf, 0.22), lo = darken(leaf, 0.12);
  ell(x - 15 * s, y - 42 * s, 19 * s, 17 * s, lo); ell(x + 16 * s, y - 40 * s, 18 * s, 16 * s, lo);
  ell(x, y - 58 * s, 26 * s, 24 * s, leaf); ell(x - 8 * s, y - 66 * s, 12 * s, 9 * s, hi);
}
function pPine(x, y, s, c) {
  ctx.fillStyle = c;
  for (let i = 0; i < 3; i++) { const w = (26 - i * 6) * s, yy = y - (14 + i * 22) * s; ctx.beginPath(); ctx.moveTo(x - w, yy); ctx.lineTo(x, yy - 38 * s); ctx.lineTo(x + w, yy); ctx.closePath(); ctx.fill(); }
  ctx.fillRect(x - 3 * s, y - 16 * s, 6 * s, 18 * s);
}
function pBush(x, y, s, c) {
  ell(x - 16 * s, y - 6 * s, 15 * s, 12 * s, darken(c, 0.08)); ell(x + 15 * s, y - 5 * s, 14 * s, 11 * s, darken(c, 0.08));
  ell(x, y - 12 * s, 19 * s, 16 * s, c); ell(x - 5 * s, y - 17 * s, 8 * s, 5 * s, lighten(c, 0.2));
}
function pFlower(x, y, s, c) {
  ctx.strokeStyle = '#4c9e3e'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 9 * s); ctx.stroke();
  for (let k = 0; k < 5; k++) { const a = k * TAU / 5; ell(x + Math.cos(a) * 3.2 * s, y - 11 * s + Math.sin(a) * 3.2 * s, 2.6 * s, 2.6 * s, c); }
  ell(x, y - 11 * s, 2 * s, 2 * s, '#ffe066');
}
function pMountain(x, base, w, h, c, snow) {
  ctx.fillStyle = lg(0, base - h, 0, base, c, lighten(c, 0.35));
  ctx.beginPath(); ctx.moveTo(x - w / 2, base); ctx.quadraticCurveTo(x - w * 0.12, base - h * 0.9, x, base - h); ctx.quadraticCurveTo(x + w * 0.14, base - h * 0.88, x + w / 2, base); ctx.closePath(); ctx.fill();
  if (snow) {
    ctx.save(); ctx.clip(); ctx.fillStyle = snow; ctx.beginPath(); const y0 = base - h * 0.62;
    ctx.moveTo(x - w, base - h - 10); ctx.lineTo(x + w, base - h - 10); ctx.lineTo(x + w, y0);
    for (let i = 6; i >= -6; i--) ctx.lineTo(x + i * w * 0.045, y0 + (i % 2 ? 16 : -4));
    ctx.lineTo(x - w, y0); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
function pShroom(x, y, s, cap, dot, stem) {
  ctx.fillStyle = lg(x - 10 * s, 0, x + 10 * s, 0, darken(stem, 0.08), stem, darken(stem, 0.04));
  ctx.beginPath(); ctx.moveTo(x - 7 * s, y - 40 * s); ctx.quadraticCurveTo(x - 12 * s, y - 10 * s, x - 11 * s, y + 4); ctx.lineTo(x + 11 * s, y + 4); ctx.quadraticCurveTo(x + 12 * s, y - 10 * s, x + 7 * s, y - 40 * s); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 40 * s, 34 * s, 26 * s, 0, Math.PI, 0); ctx.quadraticCurveTo(x, y - 30 * s, x - 34 * s, y - 40 * s); ctx.closePath();
  ctx.fillStyle = lg(0, y - 66 * s, 0, y - 36 * s, lighten(cap, 0.18), cap, darken(cap, 0.12)); ctx.fill();
  if (dot) { ell(x - 16 * s, y - 50 * s, 5 * s, 4 * s, dot); ell(x + 2 * s, y - 58 * s, 6 * s, 4.5 * s, dot); ell(x + 19 * s, y - 48 * s, 4 * s, 3.2 * s, dot); }
}
function pCrystal(x, y, s, c, lit = true) {
  if (lit) glow(x, y - 16 * s, 46 * s, c, 0.55);
  [[-9, 0.72, -0.32], [8, 0.8, 0.3], [0, 1.15, 0]].forEach(([dx, k, rot]) => {
    ctx.save(); ctx.translate(x + dx * s, y); ctx.rotate(rot); const h = 34 * s * k, w = 7 * s * k;
    ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * 0.7); ctx.lineTo(0, -h); ctx.lineTo(w, -h * 0.7); ctx.lineTo(w, 0); ctx.closePath();
    ctx.fillStyle = lg(-w, 0, w, 0, lighten(c, 0.45), c, darken(c, 0.2)); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(-w, -h * 0.7); ctx.lineTo(0, -h); ctx.lineTo(0, 0); ctx.lineTo(-w, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
}
function pCloud(x, y, s, c = '#ffffff', shade = null) {
  if (shade) { ell(x - 28 * s, y + 5 * s, 26 * s, 15 * s, shade); ell(x + 30 * s, y + 6 * s, 28 * s, 14 * s, shade); ell(x, y + 8 * s, 40 * s, 14 * s, shade); }
  ell(x - 30 * s, y, 24 * s, 15 * s, c); ell(x + 30 * s, y + 1 * s, 26 * s, 14 * s, c); ell(x - 6 * s, y - 13 * s, 26 * s, 20 * s, c); ell(x + 14 * s, y - 6 * s, 22 * s, 16 * s, c); ell(x, y + 2 * s, 38 * s, 12 * s, c);
}
function pTower(x, base, w, h, c, win, roof) {
  ctx.fillStyle = c; ctx.fillRect(x - w / 2, base - h, w, h + 60);
  for (let i = -2; i <= 2; i++) ctx.fillRect(x - w / 2 - 4 + (i + 2) * (w + 8) / 5, base - h - 9, (w + 8) / 5 - 5, 10);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - w / 2 - 6, base - h - 8); ctx.lineTo(x, base - h - 8 - w * 0.95); ctx.lineTo(x + w / 2 + 6, base - h - 8); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 1, base - h - 8 - w * 0.95 - 16, 2, 18); ctx.beginPath(); ctx.moveTo(x + 1, base - h - w * 0.95 - 24); ctx.lineTo(x + 15, base - h - w * 0.95 - 19); ctx.lineTo(x + 1, base - h - w * 0.95 - 14); ctx.fill();
  const r = rng(Math.round(x) + 7);
  for (let yy = base - h + 24; yy < base - 20; yy += 46) if (r() < 0.75) {
    const wx = x + (r() - 0.5) * (w - 26);
    glow(wx, yy + 7, 24, win, 0.5);
    ctx.fillStyle = win; ctx.beginPath(); ctx.moveTo(wx - 6, yy + 16); ctx.lineTo(wx - 6, yy + 5); ctx.arc(wx, yy + 5, 6, Math.PI, 0); ctx.lineTo(wx + 6, yy + 16); ctx.closePath(); ctx.fill();
  }
}
function pIsland(x, y, s, grass, rock) {
  ctx.fillStyle = lg(0, y, 0, y + 70 * s, rock, darken(rock, 0.25));
  ctx.beginPath(); ctx.moveTo(x - 60 * s, y); ctx.quadraticCurveTo(x - 40 * s, y + 40 * s, x - 12 * s, y + 70 * s); ctx.quadraticCurveTo(x + 6 * s, y + 46 * s, x + 26 * s, y + 52 * s); ctx.quadraticCurveTo(x + 50 * s, y + 30 * s, x + 60 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(x + 30 * s, y + 4 * s, 5 * s, 62 * s); // waterfall
  ell(x, y, 62 * s, 12 * s, grass); ell(x - 10 * s, y - 3 * s, 40 * s, 6 * s, lighten(grass, 0.25));
  pTree(x - 22 * s, y - 2 * s, 0.55 * s, darken(grass, 0.1), '#a27b5c');
  ctx.fillStyle = '#fff3e0'; ctx.fillRect(x + 6 * s, y - 20 * s, 18 * s, 17 * s); ctx.fillStyle = '#ff8a80'; ctx.beginPath(); ctx.moveTo(x + 2 * s, y - 19 * s); ctx.lineTo(x + 15 * s, y - 33 * s); ctx.lineTo(x + 28 * s, y - 19 * s); ctx.closePath(); ctx.fill();
}
function pBalloon(x, y, s, c1, c2) {
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 22 * s, 26 * s, 0, 0, TAU); ctx.clip();
  for (let i = -2; i <= 2; i++) { ctx.fillStyle = i % 2 ? c2 : c1; ctx.beginPath(); ctx.ellipse(x + i * 10 * s, y, 6.5 * s, 27 * s, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(x - 8 * s, y - 10 * s, 7 * s, 11 * s, -0.4, 0, TAU); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(120,90,70,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 12 * s, y + 22 * s); ctx.lineTo(x - 6 * s, y + 38 * s); ctx.moveTo(x + 12 * s, y + 22 * s); ctx.lineTo(x + 6 * s, y + 38 * s); ctx.stroke();
  ctx.fillStyle = '#b98a5a'; rr(x - 7 * s, y + 37 * s, 14 * s, 10 * s, 2); ctx.fill();
}
function pFern(x, y, s, c) {
  ctx.strokeStyle = c; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + k * 10 * s, y - 26 * s, x + k * 22 * s, y - 20 * s + Math.abs(k) * 5 * s); ctx.stroke(); }
}

const BGS = [
  { // 0 Green Meadow: bright day, snowy peaks far away, rolling hills with round trees
    sky() {
      ctx.fillStyle = lg(0, 0, 0, VH, [0, '#3d9ef5'], [0.5, '#8bd0ff'], [0.85, '#dff5ff'], [1, '#f4fcff']); ctx.fillRect(0, 0, VW, VH);
      glow(820, 104, 230, '#fff7c2', 0.9); ell(820, 104, 44, 44, '#fff3a6'); ell(820, 104, 36, 36, '#fffbe0');
    },
    live(camX) {
      ctx.save(); ctx.translate(820, 104); ctx.rotate(time * 0.002); ctx.fillStyle = 'rgba(255,250,205,.16)';
      for (let k = 0; k < 10; k++) { ctx.rotate(TAU / 10); ctx.beginPath(); ctx.moveTo(52, -7); ctx.lineTo(128 + (k % 2) * 34, 0); ctx.lineTo(52, 7); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      drawClouds(camX, 6, '#ffffff', '#d9efff', 40, 190);
    },
    layers: [
      { par: 0.05, y: 190, draw() {
        const r = rng(11); spread(r, 6).forEach((x, i) => pMountain(x, 470, 300 + r() * 150, 170 + r() * 90, i % 2 ? '#8fbbe8' : '#9cc6ee', '#f7fbff'));
        ctx.fillStyle = lg(0, 380, 0, 480, 'rgba(226,245,255,0)', 'rgba(226,245,255,.9)'); ctx.fillRect(-20, 380, BG_W + 40, 110);
      } },
      { par: 0.16, y: 320, draw() {
        const f = ridge(21, 408, 34); fillRidge(f, lg(0, 370, 0, 500, '#b8ec9f', '#93dc80'));
        const r = rng(22); spread(r, 13).forEach(x => pTree(x, f(x) + 5, 0.5 + r() * 0.3, '#86cf73', '#a98f70'));
        const wx = 980, wy = f(980); // a little windmill on the far hill
        ctx.fillStyle = '#fff4e2'; ctx.beginPath(); ctx.moveTo(wx - 10, wy + 4); ctx.lineTo(wx - 7, wy - 34); ctx.lineTo(wx + 7, wy - 34); ctx.lineTo(wx + 10, wy + 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff9a8a'; ctx.beginPath(); ctx.moveTo(wx - 10, wy - 33); ctx.lineTo(wx, wy - 46); ctx.lineTo(wx + 10, wy - 33); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff9f0'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let k = 0; k < 4; k++) { const a = 0.5 + k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(wx, wy - 36); ctx.lineTo(wx + Math.cos(a) * 24, wy - 36 + Math.sin(a) * 24); ctx.stroke(); }
      } },
      { par: 0.36, y: 360, draw() {
        const f = ridge(31, 452, 26); fillRidge(f, lg(0, 420, 0, 560, '#7fd862', '#58bb46'));
        const r = rng(32);
        spread(r, 11).forEach(x => pBush(x, f(x) + 6, 0.9 + r() * 0.6, '#55b745'));
        spread(r, 7).forEach(x => pTree(x, f(x) + 6, 0.95 + r() * 0.45, '#4cae41', '#8f5d38'));
        spread(r, 26, 1).forEach(x => pFlower(x, f(x) + 10 + r() * 16, 1 + r() * 0.5, pick3(r, ['#ffffff', '#ff9ec4', '#ffe066'])));
      } },
    ],
    ambient(camX) { motes(camX, 10, '#ffffff', 0.75, 'seed'); },
  },
  { // 1 Mushroom Forest: misty green light, tall trunks, giant mushrooms, light beams and fireflies
    sky() {
      ctx.fillStyle = lg(0, 0, 0, VH, [0, '#4fbf9f'], [0.5, '#9fe6c8'], [1, '#e9fde6']); ctx.fillRect(0, 0, VW, VH);
      glow(760, 60, 330, '#fdffd6', 0.75);
    },
    live() {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 5; k++) {
        const x = 150 + k * 190, a = 0.07 + 0.04 * Math.sin(time * 0.012 + k * 1.9);
        ctx.fillStyle = lg(0, 0, 0, 470, `rgba(255,255,210,${a})`, 'rgba(255,255,210,0)');
        ctx.beginPath(); ctx.moveTo(x + 150, -10); ctx.lineTo(x + 215, -10); ctx.lineTo(x + 20, 480); ctx.lineTo(x - 90, 480); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    },
    layers: [
      { par: 0.05, y: 0, draw() {
        const r = rng(41);
        spread(r, 11).forEach(x => { const w = 34 + r() * 40; ctx.fillStyle = '#93d9bd'; ctx.beginPath(); ctx.moveTo(x - w / 2, -5); ctx.lineTo(x + w / 2, -5); ctx.lineTo(x + w * 0.62, 520); ctx.lineTo(x - w * 0.62, 520); ctx.closePath(); ctx.fill(); });
        ctx.fillStyle = '#84cfb2'; for (let x = 0; x < BG_W; x += 52) ell(x + r() * 20, 16 + r() * 34, 52 + r() * 22, 46 + r() * 20, '#84cfb2');
      } },
      { par: 0.15, y: 0, draw() {
        const r = rng(51);
        spread(r, 6).forEach(x => {
          const w = 62 + r() * 46;
          ctx.fillStyle = lg(x - w / 2, 0, x + w / 2, 0, '#5fb597', '#74c8a8', '#5aae90');
          ctx.beginPath(); ctx.moveTo(x - w / 2, -5); ctx.lineTo(x + w / 2, -5); ctx.quadraticCurveTo(x + w * 0.5, 420, x + w * 0.95, 530); ctx.lineTo(x - w * 0.95, 530); ctx.quadraticCurveTo(x - w * 0.5, 420, x - w / 2, -5); ctx.fill();
          ell(x + w * 0.1, 150 + r() * 160, w * 0.14, w * 0.2, '#52a688'); // knot hole
        });
        spread(r, 4, 1).forEach(x => pShroom(x, 478, 2.3 + r() * 1.3, '#e9a6bf', '#f8dbe6', '#bfe6d2'));
        for (let x = 0; x < BG_W; x += 60) ell(x + r() * 26, 4 + r() * 22, 60 + r() * 20, 40 + r() * 16, '#4fa98a');
      } },
      { par: 0.34, y: 300, draw() {
        const f = ridge(61, 458, 16); fillRidge(f, lg(0, 430, 0, 560, '#3fae78', '#2a8f5e'));
        const r = rng(62);
        spread(r, 9).forEach(x => pFern(x, f(x) + 8, 1 + r() * 0.6, '#2f9c68'));
        spread(r, 7).forEach((x, i) => pShroom(x, f(x) + 8, 0.9 + r() * 1.1, mix(i % 3 === 1 ? '#ffb24d' : i % 3 === 2 ? '#b98cf0' : '#ff6f61', '#9fe0c6', 0.28), '#f3f3e0', '#e9f3e0'));
        spread(r, 8).forEach(x => pBush(x, f(x) + 10, 0.8 + r() * 0.5, '#2f9a63'));
      } },
    ],
    ambient(camX) { motes(camX, 16, '#f2ff9a', 1, 'fly'); },
  },
  { // 2 Echo Cave: deep violet, stalactites, glowing crystals
    sky() {
      ctx.fillStyle = lg(0, 0, 0, VH, [0, '#1e1740'], [0.55, '#35296a'], [1, '#4b3b8a']); ctx.fillRect(0, 0, VW, VH);
      glow(640, 300, 520, '#8f7af0', 0.45); glow(250, 380, 300, '#58e6ff', 0.18);
    },
    layers: [
      { par: 0.05, y: 0, draw() {
        const r = rng(71);
        spread(r, 5).forEach(x => { const w = 110 + r() * 110; ctx.fillStyle = lg(x - w / 2, 0, x + w / 2, 0, '#2a2156', '#332867', '#281f52'); ctx.beginPath(); ctx.moveTo(x - w * 0.8, -5); ctx.quadraticCurveTo(x - w * 0.3, 260, x - w * 0.75, 580); ctx.lineTo(x + w * 0.75, 580); ctx.quadraticCurveTo(x + w * 0.3, 260, x + w * 0.8, -5); ctx.closePath(); ctx.fill(); });
        ctx.fillStyle = '#261d50'; for (let x = 0; x < BG_W; x += 44) { const h = 30 + r() * 80; ctx.beginPath(); ctx.moveTo(x - 30, -5); ctx.lineTo(x + 30, -5); ctx.lineTo(x + r() * 10, h); ctx.closePath(); ctx.fill(); }
      } },
      { par: 0.16, y: 0, draw() {
        const r = rng(81);
        for (let x = 20; x < BG_W; x += 58 + r() * 40) { const h = 50 + r() * 170, w = 16 + r() * 22; ctx.fillStyle = lg(x - w, 0, x + w, 0, '#463a86', '#3a2f74'); ctx.beginPath(); ctx.moveTo(x - w, -5); ctx.lineTo(x + w, -5); ctx.quadraticCurveTo(x + w * 0.25, h * 0.5, x, h); ctx.quadraticCurveTo(x - w * 0.25, h * 0.5, x - w, -5); ctx.fill(); }
        spread(r, 8).forEach(x => { const h = 60 + r() * 150, w = 22 + r() * 26; ctx.fillStyle = lg(x - w, 0, x + w, 0, '#4a3d8c', '#3c3078'); ctx.beginPath(); ctx.moveTo(x - w, 520); ctx.quadraticCurveTo(x - w * 0.3, 500 - h * 0.5, x, 500 - h); ctx.quadraticCurveTo(x + w * 0.3, 500 - h * 0.5, x + w, 520); ctx.closePath(); ctx.fill(); });
        spread(r, 6, 1).forEach((x, i) => pCrystal(x, 474, 1.1 + r() * 0.8, i % 2 ? '#7c8cff' : '#58e6ff'));
      } },
      { par: 0.36, y: 300, draw() {
        const f = ridge(91, 456, 20, [2, 3, 5, 9]); fillRidge(f, lg(0, 430, 0, 560, '#5d4ea6', '#43387f'));
        const r = rng(92);
        spread(r, 9).forEach((x, i) => pCrystal(x, f(x) + 8, 0.7 + r() * 0.7, i % 3 === 0 ? '#ff8ad8' : i % 3 === 1 ? '#6ff2ff' : '#b79bff'));
        spread(r, 10).forEach(x => { glow(x, f(x) - 2, 22, '#8dffd6', 0.6); pShroom(x, f(x) + 6, 0.32 + r() * 0.2, '#7df0d0', null, '#cffff0'); });
      } },
    ],
    ambient(camX) { motes(camX, 22, '#9af6ff', 0.9, 'rise'); },
  },
  { // 3 Cloud Sky: pastel sunrise, floating islands and balloons above a sea of clouds
    sky() {
      ctx.fillStyle = lg(0, 0, 0, VH, [0, '#62aefc'], [0.42, '#a9d4ff'], [0.75, '#ffd3e8'], [1, '#fff0d6']); ctx.fillRect(0, 0, VW, VH);
      glow(250, 330, 380, '#fff2c9', 0.85); ell(250, 330, 56, 56, '#fff6d9');
      ctx.save(); ctx.globalAlpha = 0.28; ctx.lineWidth = 9; RAINBOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(760, 560, 330 - i * 9, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }); ctx.restore();
    },
    live(camX) { drawClouds(camX, 4, '#ffffff', '#ffe6f2', 30, 150); },
    layers: [
      { par: 0.04, y: 300, draw() {
        const f = ridge(101, 430, 26), r = rng(102);
        for (let x = -20; x < BG_W + 40; x += 38) ell(x, f(x), 42 + r() * 16, 32 + r() * 12, '#ffe4f1');
        fillRidge(x => f(x) + 6, lg(0, 430, 0, 520, '#ffe4f1', '#fff4e6'));
      } },
      { par: 0.13, y: 40, draw() {
        const r = rng(111);
        pIsland(240, 230, 1.15, '#9be07a', '#c9a184'); pIsland(820, 300, 0.85, '#9be07a', '#c9a184'); pIsland(1290, 200, 1.0, '#9be07a', '#c9a184');
        pBalloon(560, 170, 1.1, '#ff8a80', '#fff3e0'); pBalloon(1090, 120, 0.8, '#7cc6ff', '#fff59d'); pBalloon(60, 110, 0.65, '#c7a6ff', '#ffffff');
        for (let i = 0; i < 6; i++) pCloud(r() * BG_W, 330 + r() * 70, 0.7 + r() * 0.5, '#ffffff', '#f3e3ff');
      } },
      { par: 0.34, y: 340, draw() {
        const f = ridge(121, 470, 14), r = rng(122);
        for (let x = -20; x < BG_W + 40; x += 44) ell(x, f(x) + 12, 50 + r() * 14, 34 + r() * 10, '#f4c3e3');
        for (let x = 0; x < BG_W + 40; x += 44) ell(x, f(x) + 20, 44 + r() * 14, 30 + r() * 10, '#ffd9ee');
        fillRidge(x => f(x) + 30, lg(0, 470, 0, 576, '#ffd9ee', '#c9b6f2'));
      } },
    ],
    ambient(camX) { motes(camX, 14, '#fff6b0', 0.95, 'twinkle'); birds(camX); },
  },
  { // 4 Owl Tower: dusk, big moon, castle silhouettes with lit windows
    sky() {
      ctx.fillStyle = lg(0, 0, 0, VH, [0, '#1d1a55'], [0.38, '#4a3a92'], [0.66, '#a9579b'], [0.86, '#ff976b'], [1, '#ffd08c']); ctx.fillRect(0, 0, VW, VH);
      const r = rng(131); for (let i = 0; i < 90; i++) { const y = r() * 300; ell(r() * VW, y, 0.6 + r() * 1.2, 0.6 + r() * 1.2, `rgba(255,255,255,${(0.9 - y / 400) * (0.4 + r() * 0.6)})`); }
      glow(790, 118, 210, '#fff3c4', 0.7); ell(790, 118, 46, 46, '#fff7dc'); ell(776, 104, 9, 9, '#f3e6b8'); ell(806, 128, 6, 6, '#f3e6b8'); ell(784, 140, 4, 4, '#f3e6b8');
    },
    live() {
      const r = rng(132);
      for (let i = 0; i < 14; i++) { const x = r() * VW, y = r() * 240, a = 0.5 + 0.5 * Math.sin(time * 0.05 + i * 2.4); twinkle(x, y, 3 + a * 5, '#ffffff', 0.35 + a * 0.6); }
      const st = time % 620; if (st < 34) { const x = 160 + st * 9, y = 50 + st * 3.2; ctx.strokeStyle = lg(x - 70, y - 25, x, y, 'rgba(255,255,255,0)', 'rgba(255,255,255,.9)'); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 70, y - 25); ctx.lineTo(x, y); ctx.stroke(); }
    },
    layers: [
      { par: 0.05, y: 240, draw() { fillRidge(ridge(141, 410, 70, [2, 3, 5, 8, 13]), lg(0, 320, 0, 500, '#59469c', '#9a5aa4')); } },
      { par: 0.14, y: 90, draw() {
        const r = rng(151), c = '#3b2f78';
        ctx.fillStyle = c; ctx.fillRect(-20, 446, BG_W + 40, 140); for (let x = 0; x < BG_W; x += 24) ctx.fillRect(x, 436, 14, 12);
        spread(r, 6).forEach(x => pTower(x, 452, 54 + r() * 34, 150 + r() * 170, c, '#ffd66b', '#4a3a8c'));
      } },
      { par: 0.34, y: 300, draw() {
        const f = ridge(161, 464, 12), r = rng(162), c = '#272153';
        fillRidge(f, c); spread(r, 22, 1).forEach(x => pPine(x, f(x) + 6, 0.8 + r() * 0.9, c));
        spread(r, 5).forEach(x => { glow(x, f(x) - 22, 30, '#ffcf7a', 0.75); ctx.fillStyle = '#1e1a45'; ctx.fillRect(x - 1.5, f(x) - 22, 3, 30); ell(x, f(x) - 24, 5, 6, '#ffe6a8'); });
      } },
    ],
    ambient(camX) { motes(camX, 12, '#ffd98a', 1, 'fly'); },
  },
];
function pick3(r, arr) { return arr[Math.floor(r() * arr.length)]; }

function drawClouds(camX, n, c, shade, y0, y1) {
  const s = sprite('bgcloud' + c + shade, 190, 96, () => pCloud(95, 54, 1.25, c, shade), bgScale());
  const span = VW + 320, r = rng(n * 13 + y0);
  for (let i = 0; i < n; i++) {
    const k = 0.55 + r() * 0.75, par = 0.04 + k * 0.05, y = y0 + r() * (y1 - y0);
    const x = ((i * span / n + r() * 120 - camX * par - time * (0.05 + k * 0.08)) % span + span) % span - 220;
    ctx.globalAlpha = 0.9; ctx.drawImage(s.c, x, y, s.w * k, s.h * k);
  }
  ctx.globalAlpha = 1;
}
// floating specks in the air; positions are a pure function of time, so nothing needs to be stored
function motes(camX, n, color, alpha, mode) {
  const r = rng(n * 31 + mode.length), span = VW + 80;
  for (let i = 0; i < n; i++) {
    const bx = r() * span, by = 60 + r() * 380, ph = r() * TAU, sp = 0.3 + r() * 0.7, par = 0.5 + r() * 0.4;
    let x = bx - camX * par, y = by, a = alpha, rad = 2 + r() * 2;
    if (mode === 'seed') { x += time * 0.35 * sp; y += Math.sin(time * 0.02 * sp + ph) * 26; a *= 0.55 + 0.3 * Math.sin(time * 0.03 + ph); }
    else if (mode === 'fly') { x += Math.sin(time * 0.011 * sp + ph) * 60; y += Math.cos(time * 0.017 * sp + ph * 2) * 34; a *= 0.25 + 0.75 * Math.max(0, Math.sin(time * 0.05 * sp + ph)); }
    else if (mode === 'rise') { y = 470 - ((by + time * 0.35 * sp) % 440); x += Math.sin(time * 0.02 + ph) * 14; a *= Math.min(1, (470 - y) / 60) * Math.min(1, y / 80); }
    else { a *= Math.max(0, Math.sin(time * 0.045 * sp + ph)); }
    x = ((x % span) + span) % span - 40;
    if (a <= 0.02) continue;
    if (mode === 'twinkle') twinkle(x, y, 5 + rad * 2, color, a);
    else if (mode === 'seed') { ctx.globalAlpha = a; ell(x, y, rad * 0.9, rad * 0.9, color); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 8); ctx.stroke(); ctx.globalAlpha = 1; }
    else { glow(x, y, rad * 5, color, a * 0.8); ctx.globalAlpha = a; ell(x, y, rad * 0.7, rad * 0.7, '#ffffff'); ctx.globalAlpha = 1; }
  }
}
function birds(camX) {
  ctx.strokeStyle = 'rgba(120,110,170,.7)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const span = VW + 200, x = ((i * 380 + time * (0.5 + i * 0.12) - camX * 0.1) % span + span) % span - 100, y = 90 + i * 46 + Math.sin(time * 0.02 + i) * 14, f = Math.sin(time * 0.16 + i * 2) * 5;
    ctx.beginPath(); ctx.moveTo(x - 9, y - f); ctx.quadraticCurveTo(x - 4, y - 3, x, y + 1); ctx.quadraticCurveTo(x + 4, y - 3, x + 9, y - f); ctx.stroke();
  }
}

let bgTheme = -1;
function drawBackground(ti, camX) {
  if (bgTheme !== ti) { dropSprites('bg'); bgTheme = ti; } // keep only one theme's scenery in memory
  if (lv && panorama(ti, camX)) return;
  const B = BGS[ti];
  blit(sprite('bgsky' + ti, VW, VH, B.sky, bgScale()), 0, 0);
  if (B.live) B.live(camX);
  B.layers.forEach((L, i) => blitStrip(strip('bgl' + ti + '_' + i, L.y, L.draw), L.y, L.par, camX));
  if (B.ambient) B.ambient(camX);
}
// A failed or slow image load leaves the procedural sprites fully playable.
const WORLDS = ['meadow', 'forest', 'cavern', 'clouds', 'tower'];
const VOYAGE_ART = ['laguna','railway','clocktown','bakery','lantern','archipelago'];
const art = {};
function loadArt(name) {
  if (art[name]) return;
  const img = new Image();
  img.decoding = 'async';
  img.src = (VOYAGE_ART.includes(name)?'art-v3/':'art-v2/') + name + '.webp';
  art[name] = img;
}
function ready(name) { return art[name]?.complete && art[name].naturalWidth > 0; }
['festival', 'props', 'meadow', 'terrain', 'islands', 'extras'].forEach(loadArt);

// Source rectangles exclude adjacent artwork and include a little soft edge.
const PROPS = [
  [82,8,248,402], [440,39,374,360], [877,28,338,373],
  [26,440,365,366], [429,425,398,387], [864,419,366,398],
  [7,850,409,365], [431,844,395,385], [844,843,397,384],
];
function prop(i, cx, cy, w, h) {
  if (!ready('props')) return false;
  ctx.drawImage(art.props, ...PROPS[i], cx-w/2, cy-h/2, w, h);
  return true;
}
const DETAILS = [
  [64,4,395,495],[525,66,486,398],[1115,96,316,392],
  [12,528,500,458],[517,590,500,339],[1034,588,491,390],
];
function detail(i,x,y,w,h) {
  if (!ready('extras')) return false;
  ctx.drawImage(art.extras, ...DETAILS[i], x-w/2,y-h/2,w,h);
  return true;
}
function island(i, cx, cy, size) {
  if (!ready('islands')) return false;
  const row = i < 3 ? [0,488] : [488,536];
  ctx.drawImage(art.islands, i % 3 * 512, row[0], 512, row[1],
    cx - size/2, cy - size/2, size, size);
  return true;
}

function panorama(ti, scroll) {
  const name = lv.scene||WORLDS[ti];
  if (!ready(name)) return false;
  const progress = clamp(scroll / (lv.W * T - VW), 0, 1);
  const w = ti === 0 ? 1344 : 1376;
  const pan = (w - VW) * (ti === 0 || name==='clocktown' ? 0.84 + 0.16 * progress : progress);
  ctx.drawImage(art[name], -pan, 0, w, VH);
  // Atmospheric haze keeps collectibles distinct from distant scenery.
  const haze = ['#cdfff5','#baf9db','#3e3587','#ffe6fa','#483e8f'][ti];
  ctx.fillStyle = lg(0, 100, 0, VH, rgba(haze, 0), rgba(haze, 0.17), rgba(haze, 0.32));
  ctx.fillRect(0, 100, VW, VH - 100);
  if (ti === 0 || ti === 3) birds(scroll);
  if (ti === 4) {
    const t = (time % 390) / 55;
    if (t < 1) {
      const x = 780 - 230 * t, y = 70 + 96 * t;
      twinkle(x, y, 7, '#fff8d9', Math.sin(Math.PI * t));
      ctx.strokeStyle = lg(x,y,x+60,y-25,'#fff9d7','rgba(255,255,255,0)');
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+60,y-25); ctx.stroke();
    }
  }
  if(name==='lantern'){
    for(let i=0;i<11;i++){
      const x=((137*i-scroll*.15+Math.sin(time*.009+i)*14)%1180+1180)%1180-70;
      const y=425-((time*.23+i*73)%474);
      glow(x,y,19,'#ffaf3a',.52);
      ell(x,y,3+i%3,6+i%3,'#ffad52');
      ell(x,y+3,2,3,'#fffcc1');
    }
  }
  if(name==='laguna') {
    for(let i=0;i<13;i++){
      const x=((207*i-scroll*.27+Math.sin(time*.018+i)*23)%1100+1100)%1100-38;
      const y=500-((time*.53+i*109)%550),r=3+2*(i%4);
      ell(x,y,r,r,'#bbfaff40','#ffffff86',1.4);ell(x-r*.37,y-r*.45,r*.26,r*.17,'#fff');
    }
  }
  // The nearer silhouettes travel much faster than the panorama.
  for (let j = 0; j < 2; j++) {
    const rate = j ? 0.56 : 0.22, scale = j ? 1 : 0.68;
    const spacing = j ? 273 : 224, start = Math.floor(scroll * rate / spacing);
    ctx.save(); ctx.globalAlpha = j ? 0.68 : 0.32;
    for (let i = start - 1; i < start + 6; i++) {
      const x = i * spacing - scroll * rate + (j ? 0 : 125);
      const h = (75 + 45 * Math.sin(i * 1.73 + j * 3)) * scale;
      const y = (j ? 507 : 478) - h;
      if (ti === 0) prop(6, x, y + 94, 250, 188);
      else if (ti === 1) detail(5,x,y+92,238,186);
      else if (ti === 2) {
        pCrystal(x, 510, h / 41, i % 2 ? '#7476d8' : '#c471e6', false);
        pCrystal(x+32, 516, h / 60, '#7278de', false);
      } else if (ti === 3) detail(4,x, y+117,310,195);
      else if(!lv.scene) detail(3, x, y+68,208,188);
    }
    ctx.restore();
  }
  BGS[ti].ambient?.(scroll);
  if (ti < 2 && name!=='laguna') windPetals(scroll, false);
  return true;
}

function windPetals(scroll, front) {
  const count = front ? 6 : 16;
  for (let i=0; i<count; i++) {
    const s = (front ? 1.4 : 0.72) * (0.7 + 0.3 * Math.sin(i * 7.82));
    const phase = time * 0.022 * s + i;
    const dx = i*347 + time*s - scroll*(front ? 1.15 : 0.37);
    const x = (dx % 1100 + 1100) % 1100 - 38;
    const y = ((i*109 + time*s*0.54) % 660) - 36 + Math.sin(phase) * 28;
    ctx.save(); ctx.globalAlpha = front ? 0.58 : 0.85;
    ctx.translate(x,y); ctx.rotate(phase);
    ell(0,0,7*s, 3*s*(0.6 + 0.4*Math.sin(phase*2)),i%3 ? '#fff5d8' : '#ffa7b9');
    ctx.restore();
  }
}

// Break only at changes in height. Textures are continuous across tile boundaries.
const SURFACES = [[51,159,82],[250,158,81],[445,158,64],[647,153,76],[834,158,66]];
function terrainRuns() {
  const runs = [];
  for (let ty=0; ty<ROWS; ty++) {
    const row = lv.grid[ty];
    for (let tx=0; tx<lv.W;) {
      const c = row[tx], atTop = i => row[i] === c && (c === '=' || !ty || lv.grid[ty-1][i] !== '#');
      if ((c !== '#' && c !== '=') || !atTop(tx)) { tx++; continue; }
      let end=tx+1;
      while (end < lv.W && atTop(end)) end++;
      runs.push({x:tx*T, y:ty*T, w:(end-tx)*T, shelf:c==='=', left:row[tx-1]!=='#', right:row[end]!=='#'});
      tx=end;
    }
  }
  return runs;
}
function paintTerrain(ti) {
  const [sy, sh, cap] = SURFACES[ti];
  const img = art.terrain, repeat = 864;
  for (const {x,y,w,shelf,left,right} of (lv.runs ||= terrainRuns())) {
    if (x > cam.x+VW+10 || x+w < cam.x-10) continue;
    const top=y-4, height=shelf?48:VH-top+2;
    ctx.save();
    rr4(x-0.4,top,w+0.8,height,shelf||left?9:0,shelf||right?9:0,shelf?19:0,shelf?19:0);
    ctx.fillStyle = ti===3?'#7189df':darken(THEMES[ti].soil,0.43);
    ctx.fill();
    if (shelf || ti===3) { ctx.lineWidth=4; ctx.strokeStyle=ti===3?'#5974c3':'rgba(47,21,63,.68)'; ctx.stroke(); }
    ctx.clip();
    const row = (offset,sourceH,destY,destH) => {
      const first = Math.floor(Math.max(0,cam.x-8)/repeat);
      for (let j=first; j<=first+2; j++) {
        ctx.save();
        ctx.translate((j+(j%2))*repeat, destY); if(j%2) ctx.scale(-1,1);
        ctx.drawImage(img, 18,sy+offset,1500,sourceH, -0.4,0,repeat+0.8,destH);
        ctx.restore();
      }
    };
    if (shelf) row(0,sh-6,top,48);
    else {
      row(0,cap,top,cap*0.64);
      row(cap,sh-cap,top+cap*0.64-1,Math.max(58,height-cap*0.64+2));
    }
    ctx.fillStyle = lg(0,top,0,top+height,[0,'rgba(255,251,172,.23)'],[0.12,'rgba(255,255,255,0)'],[0.55,'rgba(20,9,48,0)'],[1,'rgba(20,9,48,.46)']);
    ctx.fillRect(x-1,top,w+2,height);
    if (left || shelf) { ctx.fillStyle = lg(x,0,x+9,0,'rgba(255,240,163,.38)','rgba(255,255,255,0)'); ctx.fillRect(x,top,9,height); }
    if (right || shelf) { ctx.fillStyle = lg(x+w-12,0,x+w,0,'rgba(29,7,46,0)','rgba(29,7,46,.5)'); ctx.fillRect(x+w-12,top,12,height); }
    ctx.restore();
  }
}

function gardenEdges(ti) {
  if (ti>1 || !ready('props')) return;
  // A close field below the walking surface, leaving the void under every gap clear.
  const first = Math.floor(cam.x*1.17/195);
  for(let i=first-1; i<=first+6; i++) {
    const x = i*195-cam.x*1.17, w = 110+55*Math.cos(i*5);
    if (x > VW+w || x < -w) continue;
    const tx=Math.floor((x+cam.x)/T);
    if ([-2,-1,0,1,2].some(d=>lv.grid[GY][tx+d] !== '#')) continue;
    if(ti===1) detail(5,x,VH+0.12*w,w,0.8*w);
    else prop(6,x,VH+0.15*w+3,w,0.82*w);
  }
  windPetals(cam.x,true);
}
// Distant layers follow the furthest explored point. Turning around won't rewind the sun.
const SKY_STOPS=[
  ['#ffe488','#f78338'], ['#446bc0','#fad36a'], ['#26c7dc','#9743ff'], ['#92ccff','#ffc1cb'],
  ['#764bb3','#2b5397'], ['#54c9f2','#394790'], ['#ffca5d','#d74f42'], ['#cb6b95','#283074'],
  ['#fc92bd','#f7b149'], ['#662336','#421275']
];
function drawWeather(){
  const i=lv.li,u=run.explored||0,t=time,wet=event?.type==='dive';
  const glowWave=(1-Math.cos(Math.PI*2*u))/2;
  const wind=(n,speed,factor=.15)=>((n+speed*t-factor*cam.x)%1230+1230)%1230-103;
  const [day,evening]=SKY_STOPS[i];
  ctx.save();
  const tint=mix(day,evening,clamp(2*u-.5,0,1));
  ctx.fillStyle=lg(0,0,0,480,rgba(tint,.075+u*.32),rgba(tint,.05+glowWave*.15),rgba(tint,0));
  ctx.fillRect(0,0,VW,480);
  if(i===0||i===1||i===6||wet){
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.fillStyle=lg(0,0,0,435,wet?'#c7ffff55':'#fffacc61','#fffef203');
    for(let k=0;k<7;k++){
      const x=wind(k*263,.12,.054)+40*Math.sin(t*.007+k),shift=wet?122:-213;
      ctx.beginPath();ctx.moveTo(x,-2);ctx.lineTo(x+18+k*2,-2);ctx.lineTo(x+shift+82,437);ctx.lineTo(x+shift-12,437);ctx.fill();
    }ctx.restore();
  }
  if(i===0){
    for(let j=0;j<4;j++){
      const x=wind(117+j*355,.39,.1),y=114+j*23+29*Math.sin(t*.021+j);
      ctx.save();ctx.translate(x,y);ctx.rotate(.21*Math.sin(t*.024+j));
      ctx.strokeStyle='#fff9c6';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,17);
      ctx.bezierCurveTo(19,32,-13,53,18*Math.sin(t*.035+j),67);ctx.stroke();
      drawShape('diamond',0,0,18,['#ff6753','#ffca44','#6b77de','#45d6a4'][j]);ctx.restore();
    }
  } else if(i===1){
    if(glowWave>.08){
      ctx.save();ctx.globalAlpha=glowWave*.55;
      ctx.strokeStyle='#d0f4ff';ctx.lineWidth=1.7;ctx.beginPath();
      for(let k=0;k<92;k++){
        const y=(k*97+t*(4+k%3))%490,x=wind(k*139,-1.1);
        ctx.moveTo(x,y);ctx.lineTo(x-3,y+12);
      }
      ctx.stroke();ctx.restore();
    }
    if(u>.46)drawRainbow(.8*clamp((u-.46)*4,0,1));
  }else if(i===2||i===4){
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let j=0;j<3;j++){
      const color=['#3be8cd','#9753fd','#f788db'][j];
      ctx.beginPath();ctx.moveTo(0,-5);
      for(let x=0;x<=1050;x+=25){
        const y=118+j*22+45*Math.sin(x*.008+t*.013+j*.9)+25*Math.sin(x*.014+t*.007);
        ctx.lineTo(x,y);
      }
      ctx.lineTo(1050,-5);ctx.closePath();ctx.fillStyle=lg(0,25,0,230,rgba(color,0),rgba(color,.09+glowWave*.19),rgba(color,.25));ctx.fill();
    }
    for(let k=0;k<24;k++){
      const x=wind(k*117,.06),y=70+k*93%277;
      twinkle(x,y,2+(k%4)*1.25,'#fff8b2',.5+.45*Math.sin(t*.055+k));
    }
    if(i===4){
      for(let k=0;k<4;k++){
        const x=wind(k*392,-2.23,.26),y=64+(k*173+time*1.1)%241;
        ctx.strokeStyle=lg(x,y,x+75,y-32,'#fff8b1','#ffe98a00');ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+75,y-32);ctx.stroke();
        starPath(x,y,7);ctx.fillStyle='#ffe691';ctx.fill();
      }
    }
    ctx.restore();
  }else if(i===3){
    for(let j=0;j<3;j++){
      const x=wind(j*452,.51+j*.08,.08),y=95+j*48+18*Math.sin(t*.019+j);
      ctx.save();ctx.translate(x,y);ctx.scale(.84+j*.21,.84+j*.21);
      paper(-10,30,20,14,4,'#c58641','#814426');
      ctx.strokeStyle='#865532';ctx.beginPath();ctx.moveTo(-12,13);ctx.lineTo(-8,32);ctx.lineTo(8,32);ctx.lineTo(12,13);ctx.stroke();
      ell(0,-5,25,29,['#f58296','#87beff','#ffb242'][j],'#ffffffbd');
      ell(0,-5,13,29,'#fff6cdbb');ell(0,-5,6,29,'#ffffffc7');ctx.restore();
    }
  }else if(i===5){
    if(wet){
      ctx.fillStyle=lg(0,0,0,480,'#36cbd5b0','#106fa6ee','#162f75f5');ctx.fillRect(0,0,VW,480);
      for(let j=0;j<16;j++){
        const x=wind(j*163,j%2?.92:1.18,.42),y=147+j*79%286+11*Math.sin(t*.04+j);
        ctx.save();ctx.translate(x,y);ctx.globalAlpha=.29;ctx.fillStyle='#a2f6ff';
        ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-24,-9);ctx.lineTo(-24,9);ctx.fill();ell(0,0,16,8,'#a2f6ff');ell(8,-2,2,2,'#125473');ctx.restore();
      }
    }else{
      const x=941-51*u,y=48,angle=85+145*Math.sin(t*.026);
      ctx.fillStyle=lg(0,0,x,y,'#fff0bb00','#fff8cb94');ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(0,angle-53);ctx.lineTo(0,angle+55);ctx.fill();
      glow(x,y,40,'#ffffaf',.6);
      for(let j=0;j<22;j++)twinkle(wind(j*231,.15),317+(j*53)%106,3+j%4,'#fff',.5+.49*Math.sin(t*.1+j));
    }
  } else if(i===6||i===7||i===8){
    if(i===7){
      for(let j=0;j<26;j++)twinkle(wind(j*143,.08),56+(j*37)%171,3+j%4,'#fff',u*(.6+.4*Math.sin(t*.05+j)));
    }
    for(let j=0;j<24;j++){
      const x=wind(131*j,i===6?-1.06:.41,.25)+22*Math.sin(t*.019+j);
      const y=((j*103+t*(.82+j%4*.27))%505)-24;
      ctx.save();ctx.translate(x,y);ctx.rotate(.7*t*.03+j);ctx.globalAlpha=.67;
      if(i===8)paper(-6,-2,12,4,2,['#fff3ea','#e55285','#ffcb49','#4dc8c4'][j%4]);
      else ell(0,0,9,2.8,i===7?'#ffd269':mix('#83be43','#ec5a23',u));
      ctx.restore();
    }
  }else{
    for(let j=0;j<4;j++){
      const phase=((time+105*j)%330)/330;
      if(phase>.46+.2*u)continue;
      const x=wind(54+j*307,.09),y=104+j%3*42;
      const r=(1-(1-phase)**4)*78;
      for(let k=0;k<22;k++){
        const angle=k*TAU/22;
        ell(x+Math.sin(angle)*r,y+Math.cos(angle)*r+phase*phase*80,2.1,2.1,rgba(['#ffe275','#ffa5f6','#7de7ff','#fff'][j],1-phase*1.45));
      }
    }
  }
  if(event?.type==='express'){
    ctx.globalAlpha=.65;
    for(let j=0;j<4;j++){
      const x=wind(359*j,-3.8,.88);
      drawMover({car:1,x,y:392+Math.sin(time*.2)*1.5,w:120});
      drawMover({car:2,x:x+121,y:392+Math.sin(time*.2)*1.5,w:120});
    }
    paper(0,452,VW,9,2,'#fab95d','#73382c');
  }
  ctx.restore();
}
// ====================== drawing: tiles ======================
const TP = 12; // sprite padding around a tile, room for grass tufts and soft edges
const tileSprite = (key, draw) => sprite(key, T + TP * 2, T + TP * 2, () => { ctx.translate(TP, TP); draw(); });
const blitTile = (s, x, y) => ctx.drawImage(s.c, x - TP, y - TP, s.w, s.h);

function sideShade(L, R) {
  if (L) { ctx.fillStyle = lg(0, 0, 11, 0, 'rgba(40,20,50,.3)', 'rgba(40,20,50,0)'); ctx.fillRect(0, 0, 11, T); }
  if (R) { ctx.fillStyle = lg(T - 11, 0, T, 0, 'rgba(40,20,50,0)', 'rgba(40,20,50,.3)'); ctx.fillRect(T - 11, 0, 11, T); }
}
function groundColor(P, deep) { return P.style === 'cloud' ? ['#dfe6ff', '#cfd8fb', '#bfcaf5'][deep] : darken(P.soil, deep * 0.075); }
function groundBody(P, L, R, deep, v) {
  const r = rng(v * 17 + deep * 5 + 3), base = groundColor(P, deep);
  ctx.fillStyle = base; ctx.fillRect(0, 0, T, T);
  if (P.style === 'turf') {
    for (let i = 0; i < 3; i++) ell(9 + r() * 30, 22 + r() * 18, 3 + r() * 4, 2 + r() * 2.5, darken(base, 0.13));
    for (let i = 0; i < 2; i++) ell(9 + r() * 30, 20 + r() * 20, 1.6 + r() * 2, 1.4 + r() * 1.4, lighten(base, 0.2));
    if (v === 2) { ell(30, 34, 5.5, 4, '#cfc4b6'); ell(28.5, 32.8, 2, 1.2, '#efe8de'); }
  } else if (P.style === 'rock') {
    for (let i = 0; i < 3; i++) {
      const x = 6 + r() * 30, y = 14 + r() * 26, s = 7 + r() * 9;
      ctx.fillStyle = i % 2 ? lighten(base, 0.12) : darken(base, 0.16);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y - s * 0.4); ctx.lineTo(x + s * 1.2, y + s * 0.5); ctx.lineTo(x + s * 0.3, y + s * 0.8); ctx.closePath(); ctx.fill();
    }
    if (v === 1) { ell(34, 30, 2.4, 2.4, '#bfb2ff'); ell(14, 38, 1.6, 1.6, '#8af4ff'); }
  } else if (P.style === 'brick') {
    ctx.fillStyle = darken(base, 0.26); ctx.fillRect(0, 0, T, T);
    for (let row = 0; row < 3; row++) for (let k = -1; k < 2; k++) {
      const x = k * 24 + (row % 2 ? 12 : 0) + 1, y = row * 16 + 1, whole = x >= 0 && x + 22 <= T; // bricks that cross into the next tile keep the plain colour
      const c = !whole ? base : r() < 0.3 ? lighten(base, 0.1) : r() < 0.4 ? darken(base, 0.08) : base;
      ctx.fillStyle = c; rr(x, y, 22, 14, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x + 2, y + 1.5, 18, 2);
    }
  } else { // cloud
    ell(12 + r() * 24, 24 + r() * 14, 9 + r() * 5, 5 + r() * 3, 'rgba(150,165,235,.3)');
    ell(10 + r() * 26, 20 + r() * 20, 6, 3.5, 'rgba(255,255,255,.6)');
    if (L) for (const y of [16, 36]) ell(1, y, 7, 11, base, '#93a5ea', 1.8);
    if (R) for (const y of [16, 36]) ell(T - 1, y, 7, 11, base, '#93a5ea', 1.8);
    if (L || R) { ctx.fillStyle = base; ctx.fillRect(L ? 2 : 0, 0, T - (L ? 2 : 0) - (R ? 2 : 0), T); }
    return;
  }
  sideShade(L, R);
}
function groundCap(P, L, R, v) {
  const r = rng(v * 29 + 5), g = P.grass, hi = lighten(g, 0.34), lo = darken(g, 0.28);
  const x0 = L ? -4 : 0, x1 = R ? T + 4 : T;
  if (P.style === 'cloud') {
    // fluffy white top with a blue rim, so the edge of a cloud is easy to see against the sky
    if (L) ell(-2, 6, 9, 9, '#ffffff', '#8fa2ea', 2); if (R) ell(T + 2, 6, 9, 9, '#ffffff', '#8fa2ea', 2);
    for (const cx of [8, 24, 40]) ell(cx, 3, 11.5, 11, '#ffffff', '#8fa2ea', 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(L ? -2 : -0.5, 3, T + (L ? 2 : 0.5) + (R ? 2 : 0.5), 9);
    for (const cx of [0, 16, 32, 48]) ell(cx, 12, 8.4, 4.4, '#ffffff');
    for (const cx of [7, 23, 39]) ell(cx, -3, 5, 2.2, 'rgba(255,255,255,1)');
    return;
  }
  const thick = P.style === 'turf' ? 10 : 6, rad = P.style === 'turf' ? 8 : 5.4, n = P.style === 'turf' ? 3 : 4, stepX = T / n;
  const path = dy => {
    ctx.beginPath(); ctx.moveTo(x0 + (L ? 7 : 0), -1); ctx.lineTo(x1 - (R ? 7 : 0), -1);
    if (R) ctx.quadraticCurveTo(x1, -1, x1, 6);
    ctx.lineTo(x1, thick + dy);
    for (let i = n - 1; i >= 0; i--) ctx.arc(stepX * (i + 0.5), thick + dy, rad, 0, Math.PI);
    ctx.lineTo(x0, thick + dy);
    if (L) ctx.quadraticCurveTo(x0, -1, x0 + 7, -1); else ctx.lineTo(x0, -1);
    ctx.closePath();
  };
  path(3); ctx.fillStyle = 'rgba(30,15,40,.25)'; ctx.fill(); // soft shadow on the soil
  path(0); ctx.fillStyle = lg(0, 0, 0, thick + rad, g, darken(g, 0.1)); ctx.fill();
  ctx.strokeStyle = lo; ctx.lineWidth = 1.8; ctx.beginPath(); // dark rim along the scallops only (no vertical seams)
  for (let i = n - 1; i >= 0; i--) ctx.arc(stepX * (i + 0.5), thick, rad, 0, Math.PI);
  ctx.stroke();
  ctx.fillStyle = hi; ctx.fillRect(x0 + (L ? 5 : -0.5), 0.5, x1 - x0 - (L ? 5 : -0.5) - (R ? 5 : -0.5), 3.4);
  if (P.style === 'turf') { // little blades sticking up
    for (let i = 0; i < 3; i++) { const x = 5 + r() * 38, h = 4 + r() * 5; ctx.fillStyle = i ? g : hi; ctx.beginPath(); ctx.moveTo(x - 3, 0); ctx.quadraticCurveTo(x - 1, -h, x + 1.5, -h - 1); ctx.quadraticCurveTo(x + 1, -h * 0.4, x + 3, 0); ctx.closePath(); ctx.fill(); }
  } else if (P.style === 'rock') { ell(8 + r() * 30, 4, 2, 2, '#ffffff'); ell(8 + r() * 30, 7, 1.4, 1.4, '#e9fff8'); }
}
function drawGround(tx, ty, P, ti) {
  const g = lv.grid, x = tx * T, y = ty * T;
  const top = ty === 0 || g[ty - 1][tx] !== '#';
  const L = tx > 0 && g[ty][tx - 1] !== '#', R = tx < lv.W - 1 && g[ty][tx + 1] !== '#';
  const deep = top ? 0 : ty > GY ? 2 : 1; // darker with depth, in even horizontal bands
  const v = (tx * 7 + ty * 3) % 4;
  ctx.fillStyle = P.style === 'brick' ? darken(groundColor(P, deep), 0.26) : groundColor(P, deep); ctx.fillRect(x - 0.5, y - 0.5, T + 1, T + 1); // underfill hides hairline seams between sprites
  blitTile(groundSprite(P, ti, top, L, R, deep, v), x, y);
}
function groundSprite(P, ti, top, L, R, deep, v) {
  return tileSprite(`g${ti}${+top}${+L}${+R}${deep}${v}`, () => {
    ctx.save(); if (P.style !== 'cloud') { ctx.beginPath(); ctx.rect(0, 0, T, T); ctx.clip(); }
    groundBody(P, L, R, deep, v); ctx.restore(); if (top) groundCap(P, L, R, v);
  });
}
// a plain strip of ground for the title screen (no level loaded)
function drawGroundStrip(ti, camX) {
  const P = THEMES[ti], t0 = Math.floor(camX / T);
  for (let i = 0; i <= VW / T + 1; i++) for (let row = 0; row < 2; row++) {
    const tx = t0 + i, x = tx * T - camX, y = (GY + row) * T, v = ((tx * 7 + row * 3) % 4 + 4) % 4;
    ctx.fillStyle = groundColor(P, row); ctx.fillRect(x - 0.5, y - 0.5, T + 1, T + 1);
    blitTile(groundSprite(P, ti, row === 0, false, false, row, v), x, y);
  }
}
// floating chunk: same material as the ground, rounded underneath
function drawPlatform(tx, ty, P, ti) {
  const g = lv.grid, x = tx * T, y = ty * T;
  const L = tx === 0 || g[ty][tx - 1] !== '=', R = tx === lv.W - 1 || g[ty][tx + 1] !== '=', v = (tx * 5 + ty) % 4;
  ctx.fillStyle = groundColor(P, 0); ctx.fillRect(x + (L ? 12 : -0.5), y + 14, T + 0.5 - (L ? 12 : -0.5) - (R ? 12 : 0), T - 34); // hides seams inside a long platform
  blitTile(tileSprite(`p${ti}${+L}${+R}${v}`, () => {
    const H = T - 3, r = rng(v + 41), base = groundColor(P, 0);
    ctx.save(); rr4(0, 0, T, H, L ? 9 : 0, R ? 9 : 0, R ? 17 : 0, L ? 17 : 0); ctx.clip();
    groundBody(P, false, false, 0, v);
    ctx.fillStyle = lg(0, H - 18, 0, H, 'rgba(30,15,50,0)', P.style === 'cloud' ? 'rgba(150,160,230,.35)' : 'rgba(30,15,50,.38)'); ctx.fillRect(0, H - 18, T, 18);
    ctx.restore();
    if (P.style !== 'cloud') {
      ctx.strokeStyle = darken(base, 0.42); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath();
      if (L) { ctx.moveTo(0, 12); ctx.lineTo(0, H - 17); ctx.quadraticCurveTo(0, H, 17, H); } else ctx.moveTo(0, H);
      ctx.lineTo(T - (R ? 17 : 0), H); if (R) { ctx.quadraticCurveTo(T, H, T, H - 17); ctx.lineTo(T, 12); }
      ctx.stroke();
      if (P.style === 'turf') { ctx.fillStyle = darken(base, 0.2); const rx = 12 + r() * 22; ctx.beginPath(); ctx.moveTo(rx - 4, H); ctx.quadraticCurveTo(rx, H + 9, rx + 1, H + 10); ctx.quadraticCurveTo(rx + 2, H + 5, rx + 5, H); ctx.fill(); }
      if (P.style === 'rock' && v % 2) { ctx.fillStyle = '#8af4ff'; ctx.beginPath(); ctx.moveTo(20, H); ctx.lineTo(24, H + 9); ctx.lineTo(28, H); ctx.fill(); }
    } else { ctx.strokeStyle = '#8fa2ea'; ctx.lineWidth = 2; ctx.beginPath(); if (L) { ctx.moveTo(0, 12); ctx.lineTo(0, H - 17); ctx.quadraticCurveTo(0, H, 17, H); } else ctx.moveTo(0, H); ctx.lineTo(T - (R ? 17 : 0), H); if (R) { ctx.quadraticCurveTo(T, H, T, H - 17); ctx.lineTo(T, 12); } ctx.stroke(); }
    groundCap(P, L, R, v);
  }), x, y);
}

const BLOCK_COL = {
  idle: ['#ffd65c', '#f2981c', '#fffdf2', '#ffeab8'], wrong: ['#c2bdce', '#918ba3', '#eceaf1', '#d4d0dc'],
  right: ['#a4ec7c', '#3fae4a', '#f8ffe9', '#d2f6b0'], done: ['#e0d9cc', '#b9b0a2', '#f6f3ed', '#e6e0d6'],
};
function blockSprite(state) {
  return tileSprite('blk' + state, () => {
    const [b0, b1, f0, f1] = BLOCK_COL[state];
    rr(3, 6, T - 6, T - 5, 12); ctx.fillStyle = 'rgba(50,25,40,.22)'; ctx.fill();
    rr(2, 2, T - 4, T - 4, 12); ctx.fillStyle = lg(0, 2, 0, T, b0, b1); ctx.fill(); ctx.strokeStyle = darken(b1, 0.3); ctx.lineWidth = 2; ctx.stroke();
    rr(6.5, 6, T - 13, T - 14, 8); ctx.fillStyle = lg(0, 6, 0, T - 8, f0, f1); ctx.fill();
    rr(9, 8, T - 18, 6, 3); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
    ell(8, 8, 1.6, 1.6, 'rgba(255,255,255,.9)');
  });
}
function drawAnswerBlock(tx, ty) {
  const x = tx * T, y = ty * T, info = lv.blocks.get(tx + ',' + ty), ch = info.ch;
  const b = lv.bumps.get(tx + ',' + ty) || 0, live = !ch.solved && info.state !== 'wrong' && ch.q && !(ch.wait > 0);
  const off = -Math.sin(b / 10 * Math.PI) * 11 + (live ? Math.sin(time * 0.07 + tx) * 1.6 : 0);
  const state = info.state === 'wrong' ? 'wrong' : info.state === 'right' ? 'right' : (ch.solved || ch.wait > 0) ? 'done' : 'idle';
  const aimed = live && ch === activeCh && (walkTo ? walkTo.x === x + T/2 : Math.abs(player.x + player.w/2 - x - T/2) <= T/2 && player.y >= y+T);
  if (aimed) {
    const cx = x+T/2;
    ctx.save();
    ctx.fillStyle = lg(0,y+T,0,GY*T,'rgba(255,231,95,.6)','rgba(255,249,177,.09)');
    ctx.fillRect(x, y+T, T, GY*T-y-T);
    ell(cx,GY*T-2,24,6,'#fff5aa','#f69f11',2.5);
    rr(x-4,y-4+off,T+8,T+8,16); ctx.strokeStyle='#fff'; ctx.lineWidth=4; ctx.stroke();
    const ay=y+T+14+4*Math.sin(time*0.14);
    ctx.beginPath(); ctx.moveTo(cx-8,ay+6); ctx.lineTo(cx,ay-2); ctx.lineTo(cx+8,ay+6);
    ctx.lineJoin='round'; ctx.lineCap='round'; ctx.strokeStyle='#b75016'; ctx.lineWidth=8; ctx.stroke();
    ctx.strokeStyle='#fff'; ctx.lineWidth=4; ctx.stroke(); ctx.restore();
  }
  if (state === 'right') glow(x + T / 2, y + T / 2 + off, 54 + Math.sin(time * 0.15) * 6, '#fff27a', 0.9);
  else if (live && ch === activeCh) glow(x + T / 2, y + T / 2 + off, 44, '#fff3b0', 0.45 + 0.2 * Math.sin(time * 0.1 + tx));
  ctx.save(); ctx.translate(x+24, y+24+off);
  const visible=ch.announced||ch.solved;
  const clock=visible&&ch.q?.kind==='clock'&&ch.q.voice!=='elapsed';
  if(clock) ctx.scale(1.73,1.15);
  else if(live) ctx.scale(1.15,1.15);
  blitTile(blockSprite(state),-24,-24); ctx.restore();
  if (!visible) {
    cardText('?',x+24,y+25+off,27,'#b87120');
  } else if (ch.q) {
    ctx.globalAlpha = state === 'wrong' ? 0.4 : state === 'done' ? 0.55 : 1;
    const at = ch.q.answers[info.i];
    drawToken(at, x + T / 2, y + T / 2 + off - 0.5, clock?22:at.t === 'sh' ? 40 : 29, clock?65:T-9);
    ctx.globalAlpha = 1;
  }
  if (state === 'wrong') { ctx.strokeStyle = 'rgba(214,69,80,.75)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 13, y + 13 + off); ctx.lineTo(x + T - 13, y + T - 13 + off); ctx.moveTo(x + T - 13, y + 13 + off); ctx.lineTo(x + 13, y + T - 13 + off); ctx.stroke(); }
  if (state === 'right') for (let k = 0; k < 3; k++) { const a = time * 0.06 + k * 2.1; twinkle(x + T / 2 + Math.cos(a) * 32, y + T / 2 + off + Math.sin(a) * 30, 7, '#ffffff', 0.9); }
}
function crateSprite(used) {
  return tileSprite('crate' + +used, () => {
    const c0 = used ? '#d2c5b4' : '#f0c27e', c1 = used ? '#b3a594' : '#d3964c', edge = used ? '#8d7f70' : '#8f5a2a';
    rr(3, 6, T - 6, T - 5, 9); ctx.fillStyle = 'rgba(50,25,40,.22)'; ctx.fill();
    rr(2, 2, T - 4, T - 4, 8); ctx.fillStyle = lg(0, 2, 0, T, c0, c1); ctx.fill();
    ctx.strokeStyle = rgba(edge, 0.45); ctx.lineWidth = 1.5; ctx.beginPath(); for (const yy of [17, 31]) { ctx.moveTo(6, yy); ctx.lineTo(T - 6, yy); } ctx.stroke();
    rr(2, 2, T - 4, T - 4, 8); ctx.strokeStyle = edge; ctx.lineWidth = 2.6; ctx.stroke();
    rr(6.5, 6.5, T - 13, T - 13, 5); ctx.strokeStyle = rgba(edge, 0.55); ctx.lineWidth = 2; ctx.stroke();
    for (const [nx, ny] of [[9.5, 9.5], [T - 9.5, 9.5], [9.5, T - 9.5], [T - 9.5, T - 9.5]]) ell(nx, ny, 1.8, 1.8, lighten(edge, 0.35));
    if (used) { rr(13, 13, T - 26, T - 26, 5); ctx.fillStyle = 'rgba(70,50,40,.35)'; ctx.fill(); }
    else { rr(9, 7.5, T - 18, 4.5, 2); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); }
  });
}
function drawCrate(tx, ty) {
  const x = tx * T, y = ty * T, cr = lv.crates.get(tx + ',' + ty);
  const b = lv.bumps.get(tx + ',' + ty) || 0, off = -Math.sin(b / 10 * Math.PI) * 11;
  if (cr.used || !prop(1,x+24,y+24+off,51,51)) blitTile(crateSprite(cr.used), x, y + off);
  if (cr.used) return;
  ctx.save(); ctx.translate(x + T / 2, y + T / 2 + 2 + off);
  if (cr.kind === 'star') { const k = 1 + Math.sin(time * 0.12) * 0.08; ctx.scale(k, k); ctx.rotate(Math.sin(time * 0.05) * 0.15); starPath(0, 0, 13); ctx.fillStyle = RAINBOW[Math.floor(time / 8) % 6]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke(); }
  else { ctx.scale(0.62, 0.62); blitCarrot(0, 0); }
  ctx.restore();
}
// A solid, full-height gate. The light above the lock makes the boundary visible.
function drawGate(tx, ty, ti) {
  if(ty !== 0) return;
  const x=tx*T, h=GY*T, color=['#22d4ce','#48dd97','#bf79ff','#38b6ff','#b57bff'][ti];
  const barrier=sprite('portal'+ti,94,h+6,()=>{
    ctx.translate(23,0);
    ctx.fillStyle=lg(0,0,T,0,rgba(darken(color,0.5),0.83),rgba(color,0.45),'#ffffff80',rgba(color,0.48),rgba(darken(color,0.5),0.8));
    ctx.fillRect(0,0,T,h);
    for (const xx of [1,45]) {
      ctx.fillStyle='#fff9cb'; ctx.fillRect(xx,0,2,h);
      ctx.fillStyle=rgba(color,0.7); ctx.fillRect(xx+4,0,1,h);
    }
    for(let i=0; i<9;i++) {
      const y=42*i;
      ctx.beginPath(); ctx.moveTo(2,y); ctx.lineTo(24,y+20); ctx.lineTo(46,y);
      ctx.strokeStyle='#fffddb88'; ctx.lineWidth=1.8;ctx.stroke();
    }
    rr(3,h-109,42,106,9); ctx.fillStyle=lg(3,0,45,0,'#232653','#3d6089','#2d3e69','#131e48');ctx.fill();
    for(let j=0;j<3;j++) {
      const y=h-30*j;
      rr(1,y-28,46,27,4); ctx.fillStyle=lg(0,y-30,0,y,'#7084b2','#40537f','#28325d'); ctx.fill();
      ctx.lineWidth=1.6; ctx.strokeStyle='#132547';ctx.stroke();
      ctx.fillStyle='#a5b6cd';ctx.fillRect(6,y-27,35,1.4);
    }
    for(const y of [h-92,h-14]) {
      rr(-6,y,60,14,5); ctx.fillStyle=lg(0,y,0,y+14,'#fffaba','#ffda55','#ce711c','#fed066');ctx.fill();
      ctx.strokeStyle='#794319';ctx.lineWidth=1.8;ctx.stroke();
    }
    for(let i=0;i<3;i++) twinkle(24,h-27-24*i,i===1?9:5,'#7ff8ff');
  });
  blit(barrier,x-23,0);
  for(let i=0;i<8;i++) {
    const yy=(h-80)-((time*0.8+i*50)%(h-80));
    twinkle(x+24+Math.sin(i*19+time*0.025)*15,yy,4+2*Math.sin(i+time*0.08),'#ffffff',0.85);
  }
  ctx.save(); ctx.translate(x+24,h-116+Math.sin(time*0.06)*3);
  glow(0,0,64,color,0.72);
  ctx.strokeStyle='#603659'; ctx.lineWidth=12;
  ctx.beginPath(); ctx.arc(0,-10,13,Math.PI,TAU); ctx.lineTo(13,-2); ctx.stroke();
  ctx.lineWidth=7; ctx.strokeStyle='#ffe788'; ctx.stroke();
  rr(-25,-10,50,41,10);
  ctx.fillStyle=lg(0,-10,0,30,'#fff1a0','#ffc431','#f08618'); ctx.fill();
  ctx.lineWidth=2.8; ctx.strokeStyle='#824224';ctx.stroke();
  rr(-21,-7,42,33,7); ctx.lineWidth=1.8;ctx.strokeStyle='#fff6aa';ctx.stroke();
  ell(0,6,6,6,'#723137'); ctx.fillStyle='#723137'; rr(-3.5,8,7,11,3); ctx.fill();
  twinkle(-19,-5,8,'#fff');ctx.restore();
}
function drawBridge(tx, ty, ghost) {
  const x = tx * T, y = ty * T;
  if (ghost) {
    const a = 0.45 + 0.3 * Math.sin(time * 0.08 + tx * 0.9);
    ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -time * 0.3; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; rr(x + 3, y + 3, T - 6, 14, 6); ctx.stroke(); ctx.restore();
    if ((tx + Math.floor(time / 14)) % 4 === 0) twinkle(x + T / 2, y + 10, 6, '#ffffff', a);
    return;
  }
  blitTile(tileSprite('bridge' + (tx % 2), () => {
    ctx.strokeStyle = '#efe3cf'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(T / 2, -3, T, -11); ctx.stroke();
    for (const px of [0, T]) { ctx.fillStyle = '#9b6a3c'; rr(px - 3, -14, 6, 18, 2); ctx.fill(); }
    for (let i = 0; i < 2; i++) {
      const bx = i * 24 + 1; rr(bx, 2, 22, 16, 4); ctx.fillStyle = lg(0, 2, 0, 18, '#e2b47a', '#b9803f'); ctx.fill(); ctx.strokeStyle = '#7a4d22'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(bx + 3, 4, 16, 2.4); ell(bx + 11, 11, 1.5, 1.5, '#7a4d22');
    }
  }), x, y);
}
function drawTile(c, tx, ty, P, ti) {
  if (c === '#') drawGround(tx, ty, P, ti);
  else if (c === '=') drawPlatform(tx, ty, P, ti);
  else if (c === 'G') drawGate(tx, ty, ti);
  else if (c === 'A') drawAnswerBlock(tx, ty);
  else if (c === 'C') drawCrate(tx, ty);
  else if (c === 'B' || c === 'b') drawBridge(tx, ty, c === 'b');
}

// ---- little decorations growing on the ground (no collision) ----
function makeDecor() {
  const out = [], busy = new Set();
  const block = (cx, r) => { for (let k = -r; k <= r; k++) busy.add(Math.round(cx) + k); };
  lv.shrooms.forEach(m => block(m.x / T - 0.5, 1)); lv.checkpoints.forEach(c => block(c.x, 1));
  if (lv.bell) block(lv.bell.x / T - 0.5, 1); if (lv.goal) block(lv.goal.x, 5);
  for (const ch of lv.challenges) for (const [gx] of ch.tiles) busy.add(gx);
  const r = rng(lv.li * 101 + 9);
  for (let tx = 1; tx < lv.W - 1; tx++) {
    let ty = -1; for (let y = 1; y < ROWS; y++) if (lv.grid[y][tx] === '#') { ty = y; break; }
    const roll = r(), kind = Math.floor(r() * 4), v = r();
    if (ty < 1 || lv.grid[ty - 1][tx] !== '.' || busy.has(tx) || roll > 0.42) continue;
    out.push({ x: (tx + 0.2 + v * 0.6) * T, y: ty * T, kind, v, tx });
  }
  return out;
}
function drawDecor(d, P) {
  const sway = Math.sin(time * 0.04 + d.x * 0.05) * 0.08, x = d.x, y = d.y + 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sway);
  if (P.style === 'turf') {
    if (d.kind === 0) { // flower
      const c = P.name === 'forest' ? ['#ffd54f', '#ce93d8', '#ffffff'][Math.floor(d.v * 3)] : ['#ff8fb1', '#ffffff', '#ffd54f'][Math.floor(d.v * 3)];
      ctx.strokeStyle = '#3f9b3f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -8, 0, -15); ctx.stroke();
      ell(4, -6, 4, 2, '#58b84e');
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + 0.3; ell(Math.cos(a) * 4.6, -16 + Math.sin(a) * 4.6, 3.6, 3.6, c, 'rgba(74,52,42,.35)', 1); }
      ell(0, -16, 2.8, 2.8, '#ffb300');
    } else if (d.kind === 1) { // tall grass
      ctx.fillStyle = darken(P.grass, 0.06);
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 3 - 2, 0); ctx.quadraticCurveTo(k * 4, -10 - (2 - Math.abs(k)) * 4, k * 6.5, -13 - (2 - Math.abs(k)) * 5); ctx.quadraticCurveTo(k * 4 + 2, -6, k * 3 + 2, 0); ctx.fill(); }
    } else if (d.kind === 2 && P.name === 'forest') { // tiny mushrooms
      for (const [dx, s, c] of [[-5, 1, '#ff6f61'], [6, 0.7, '#ffb24d']]) { ctx.fillStyle = '#fff1dc'; rr(dx - 2 * s, -9 * s, 4 * s, 10 * s, 1.5); ctx.fill(); ctx.beginPath(); ctx.ellipse(dx, -8 * s, 7.5 * s, 6 * s, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = 'rgba(74,52,42,.4)'; ctx.lineWidth = 1; ctx.stroke(); ell(dx - 2.5 * s, -11 * s, 1.5 * s, 1.2 * s, '#fff'); }
    } else if (d.kind === 2) { ell(0, -4, 8, 5.5, '#d6ccbf', 'rgba(74,52,42,.35)', 1.2); ell(-2, -6, 3, 1.6, '#f3ede4'); }
    else { ctx.fillStyle = lighten(P.grass, 0.15); for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 4 - 2, 0); ctx.lineTo(k * 5, -8 - (k === 0 ? 4 : 0)); ctx.lineTo(k * 4 + 2, 0); ctx.fill(); } }
  } else if (P.style === 'rock') {
    if (d.kind < 2) { const c = d.kind ? '#ff8ad8' : '#6ff2ff'; ctx.rotate(-sway); pCrystal(0, 2, 0.5 + d.v * 0.25, c, false); glow(0, -8, 26, c, 0.35 + 0.15 * Math.sin(time * 0.06 + d.x)); }
    else if (d.kind === 2) { ctx.rotate(-sway); glow(0, -6, 18, '#8dffd6', 0.5); for (const [dx, s] of [[-4, 1], [5, 0.7]]) { ctx.fillStyle = '#d9fff4'; ctx.fillRect(dx - 1.2 * s, -8 * s, 2.4 * s, 9 * s); ctx.beginPath(); ctx.ellipse(dx, -7 * s, 6 * s, 5 * s, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#7df0d0'; ctx.fill(); } }
    else { ell(0, -3, 7, 4.5, '#7767bd', 'rgba(30,15,50,.4)', 1.2); }
  } else if (P.style === 'cloud') {
    if (d.kind < 2) { ctx.rotate(-sway); twinkle(0, -14 - Math.sin(time * 0.05 + d.x) * 3, 6 + d.v * 4, d.kind ? '#ffe27a' : '#ffffff', 0.55 + 0.45 * Math.sin(time * 0.07 + d.x)); }
  } else { // brick
    if (d.kind === 0) { ctx.rotate(-sway); glow(0, -22, 30, '#ffcf7a', 0.6 + 0.15 * Math.sin(time * 0.2 + d.x)); ctx.fillStyle = '#3a2f66'; ctx.fillRect(-1.5, -20, 3, 20); rr(-5, -30, 10, 12, 3); ctx.fillStyle = '#ffe9a8'; ctx.fill(); ctx.strokeStyle = '#3a2f66'; ctx.lineWidth = 2; ctx.stroke(); }
    else if (d.kind < 3) { ctx.fillStyle = P.grass; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 4 - 2, 0); ctx.lineTo(k * 5, -7 - (k === 0 ? 4 : 0)); ctx.lineTo(k * 4 + 2, 0); ctx.fill(); } }
    else { ell(0, -3, 7, 4.5, '#a79fc6', 'rgba(30,15,50,.4)', 1.2); }
  }
  ctx.restore();
}
// Exposure sheets. Each row describes a distinct drawing in local coordinates:
// forward paw x, paw lift, trailing paw x, lift, arm swing, body rise, head tilt,
// ear sweep, scarf lift. The twelve run drawings include two airborne passes.
const POSES={
  run:[
    [15,2,-12,4,1.06,2,-.09,-.1,4],[12,0,-14,5,.92,0,-.03,-.15,3],
    [7,0,-12,9,.59,-1,.01,-.12,1],[1,0,-7,11,.16,0,.04,-.06,-1],
    [-5,0,3,10,-.42,2,.04,.04,-3],[-10,2,12,7,-.89,4,-.03,.12,-2],
    [-13,4,16,2,-1.05,3,-.08,.12,1],[-15,7,12,0,-.92,1,-.03,.09,3],
    [-12,10,7,0,-.58,-1,.01,.05,4],[-6,12,1,0,-.15,0,.05,-.05,3],
    [3,10,-5,0,.5,2,.02,-.1,1],[11,7,-10,2,.88,4,-.06,-.14,0]
  ],
  jump:[[6,1,-6,0,.3,0,-.02,-.1,2],[9,2,-10,-1,.7,2,-.13,-.24,0],[16,8,-11,-2,1,3,-.18,-.21,-4],[14,10,-10,2,.83,2,-.15,-.15,-6],[11,9,-9,5,.42,1,-.07,.03,-4],[9,8,-8,7,.15,-1,0,.13,1]],
  fall:[[9,8,-9,7,.25,0,0,.11,2],[12,6,-10,5,.48,0,.05,.18,4],[14,4,-10,4,.57,0,.1,.22,7],[13,1,-11,1,.61,0,.11,.28,8]],
  glide:[[10,1,-12,6,.2,0,0,.1,2],[9,3,-11,4,0,1,-.05,.18,4],[8,5,-10,2,-.3,2,-.06,.13,5],[7,6,-9,1,-.4,1,0,-.13,1],[9,4,-10,2,0,0,.04,-.21,-1],[11,2,-12,4,.4,0,.03,-.05,0]],
  land:[[12,0,-10,0,.5,-3,.14,-.24,9],[11,0,-11,0,.38,-5,.1,-.32,7],[10,0,-10,0,.22,-3,.05,-.24,4],[8,0,-9,0,.08,0,-.03,.1,1],[7,0,-7,0,0,1,-.04,.17,-2]],
  skid:[[14,0,-5,0,-.65,0,.13,.26,5],[17,1,0,0,-.96,-3,.19,.43,8],[14,0,1,0,-.7,-2,.12,.28,6],[11,0,-4,0,-.4,-1,.1,.2,3]],
  idle:[[7,0,-7,0,0,0,0,0,0],[7,0,-7,0,.07,1,-.02,.04,1],[7,0,-7,0,.09,1,-.05,.1,2],[7,0,-7,0,.04,0,-.04,.05,1],[7,0,-7,0,-.05,-1,.02,-.08,0],[7,0,-7,0,-.04,-1,.04,-.04,-1]],
  ponder:[[7,0,-7,0,.05,0,-.1,.1,1],[8,0,-7,0,.12,1,-.17,.23,2],[8,0,-7,0,.28,1,-.22,.24,1],[8,0,-7,0,.31,0,-.21,.08,0],[7,0,-7,0,.24,0,-.13,-.1,-1],[7,0,-7,0,.15,1,-.12,.02,0]],
  cheer:[[10,0,-9,0,.6,-3,.1,-.1,1],[9,1,-9,2,.9,3,0,.17,3],[13,6,-11,5,1,6,-.13,.25,2],[15,8,-12,7,.87,8,-.21,.33,-2],[14,6,-11,5,.74,6,-.15,.22,-4],[10,3,-9,3,.68,3,-.07,.15,-3],[8,0,-7,0,.35,-2,.05,-.04,1],[7,0,-7,0,.2,0,0,0,2]],
  swim:[[5,0,-12,10,1,1,-.1,-.3,3],[8,3,-10,6,.5,2,0,-.22,1],[10,8,-9,3,-.5,0,.03,.05,0],[11,10,-8,0,-1,1,0,.07,2],[8,6,-10,4,-.25,2,-.06,-.12,4],[6,3,-12,7,.63,2,-.09,-.24,4]]
};
function actorFrame(p){
  let action='idle',index=Math.floor(time/9);
  const age=time-(p.landed??-100);
  if(event?.type==='dive'){action='swim';index=Math.floor(time/4);}
  else if(p.gliding){action='glide';index=Math.floor(time/3);}
  else if(!p.onGround){
    action=p.vy<0?'jump':'fall';index=action==='jump'?clamp(Math.floor((p.vy+14)/2.6),0,5):Math.min(3,Math.floor(p.vy/2.4));
  }else if(p.skid){action='skid';index=Math.floor((7-p.skid)/2);}
  else if(age<9){action='land';index=Math.floor(age/2);}
  else if(Math.abs(p.vx)>.45){action='run';index=Math.floor(p.stride*12/TAU);}
  else if(p.happy>0){action='cheer';index=Math.floor((70-p.happy)/3);}
  else if(activeCh?.q&&!activeCh.solved){action='ponder';index=Math.floor(time/10);}
  return {action,index:index%POSES[action].length};
}
// ====================== drawing: characters, pickups, props ======================
const SCARVES = ['#26c6da', '#ff7043', '#ab47bc', '#ffca28', '#66bb6a', 'rainbow'];
const scarfFill = i => SCARVES[i] === 'rainbow' ? lg(-12, 0, 16, 0, ...RAINBOW) : SCARVES[i] || SCARVES[0];

// soft blob shadow on whatever ground is below
function drawShadow(cx, feetY, w) {
  const tx = Math.floor(cx / T); if (tx < 0 || tx >= lv.W) return;
  for (let ty = Math.max(0, Math.floor(feetY / T)); ty < ROWS; ty++) {
    const c = lv.grid[ty][tx];
    if (c === '#' || c === '=' || c === 'B' || c === 'A' || c === 'C') {
      const d = ty * T - feetY; if (d < -6) return;
      const k = clamp(1 - d / 220, 0.25, 1);
      ctx.fillStyle = `rgba(30,15,50,${0.24 * k})`; ctx.beginPath(); ctx.ellipse(cx, ty * T + 3, w * k, 4.5 * k, 0, 0, TAU); ctx.fill(); return;
    }
  }
}

// Playable friends. Same size, same physics; only the looks differ.
const HEROES = [
  { id: 'bunny', emoji: '🐰', fur: '#ffffff', furS: '#e6e1f3', belly: '#fff5e4', inner: '#ffb1c8', ears: 'long', tail: 'puff', nose: '#ff6f9c', footA: '#f2d9cf', footB: '#ffe6da' },
  { id: 'cat', emoji: '🐱', fur: '#c3cde0', furS: '#a3b0c9', belly: '#f6f8fd', inner: '#ffb1c8', ears: 'point', tail: 'long', nose: '#ff8fb0', footA: '#e9edf6', footB: '#f6f8fd', mark: '#8593ad', leaf: ['#ffd95a', '#f0b429'] },
  { id: 'fox', emoji: '🦊', fur: '#f98a3c', furS: '#e36d27', belly: '#fff5e4', inner: '#5d4037', ears: 'point', tall: 1, tail: 'bushy', nose: '#3e2723', footA: '#5d4037', footB: '#6d4c41', arm: '#6d4c41', muzzle: '#fff5e4', leaf: ['#ff7a59', '#e04e39'] },
  { id: 'panda', emoji: '🐼', fur: '#ffffff', furS: '#e4e6ee', belly: '#ffffff', inner: '#3b3238', ears: 'round', tail: 'nub', nose: '#3b3238', footA: '#3b3238', footB: '#4a4047', arm: '#4a4047', dark: '#3b3238', patch: 1, leaf: ['#8bd65a', '#5cab3a'] },
];
const heroOf = i => HEROES[i] || HEROES[0];

function drawBunny(x, y, facing, o = {}) {
  const H = heroOf(o.hero ?? settings.hero), t = o.t ?? time;
  const run = o.run || 0, sq = o.squash || 0, air = o.air, vy = o.vy || 0;
  const action=o.frame?.action, pose=o.frame?POSES[action][o.frame.index]:null;
  const thinking=action==='ponder',swimming=action==='swim';
  const cycle = o.stride ?? t * 0.42, stride = Math.sin(cycle) * run;
  const hurt = o.mood === 'hurt', joy = o.mood === 'happy', glide = o.glide;
  const fur = H.fur, edge = H.patch ? '#261e39' : H.tall ? '#813328' : '#563c54';
  const cream = H.tall ? '#fff1cb' : '#fffaf4';
  const shade = H.tall ? '#d0401c' : H.mark ? '#6a79ac' : '#bdaaca';
  const bob = pose?-pose[5]:air ? 0 : Math.sin(t*0.068)*(1-run)*1.2 - Math.abs(stride)*3.2;
  const lean = swimming ? .57:o.skid ? -0.21 : glide ? -0.03 : air ? clamp(vy*0.012,-0.13,0.14) : run*0.13;
  const sc = o.scale || 1, leaf = glide && H.leaf;
  const scarf = scarfFill(o.scarf ?? settings.scarf);
  const paw = H.arm || cream;
  const coat = (x,y,r,base=fur,low=shade) => rg(x-r*0.35,y-r*0.55,0,r*1.55,
    [0,lighten(base,0.46)],[0.52,base],[0.86,mix(base,low,0.77)],[1,low]);
  ctx.save(); ctx.translate(x,y); ctx.scale(sc*facing*(1+sq*0.19),sc*(1-sq*0.19));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.star) {
    ctx.save(); ctx.translate(0,-34); glow(0,0,70,RAINBOW[Math.floor(t/6)%6],0.75); ctx.rotate(t*0.07);
    for(let k=0;k<6;k++) {
      ctx.rotate(TAU/6); starPath(0,-46,6.5,5,0.47,t*0.1); ctx.fillStyle=RAINBOW[k]; ctx.fill();
      ctx.strokeStyle='#fff'; ctx.lineWidth=1.4; ctx.stroke();
    }
    ctx.restore();
  }
  ctx.rotate(lean);
  // Tails follow the body one beat behind.
  ctx.save(); ctx.translate(-12,-13+bob); ctx.rotate(Math.sin(t*0.13)*0.15-run*0.24+(pose?pose[7]*1.6:0));
  if(H.tail==='long') {
    ctx.beginPath(); ctx.moveTo(2,1); ctx.bezierCurveTo(-15,3,-23,-14,-14,-19);
    ctx.strokeStyle=edge; ctx.lineWidth=11; ctx.stroke();
    ctx.strokeStyle=fur; ctx.lineWidth=7; ctx.stroke();
    for(const [u,v] of [[-14,-19],[-18,-13],[-16,-7]]) ell(u,v,3.6,2,H.mark);
  } else if(H.tail==='bushy') {
    ctx.rotate(-0.83);
    ell(0,-14,10,19,coat(0,-14,14),edge,2);
    ctx.beginPath(); ctx.ellipse(0,-14,10,19,0,0,TAU); ctx.clip(); ell(0,-31,10,10,cream);
  } else ell(-5,0,7.5,7.5,H.dark || coat(-5,0,7.5),edge,1.8);
  ctx.restore();
  const foot = (side) => {
    ctx.save();
    if(pose) {
      const i=side===1?0:2;
      ctx.translate(pose[i],-5-pose[i+1]-pose[i]*lean);ctx.rotate(-pose[i]*.035);
    } else ctx.translate(side*(7+stride*8)+(air ? side*4 : 0), -5 + (air ? -3*side : -Math.max(0,Math.cos(cycle)*side)*run*7));
    if(!pose)ctx.rotate(air ? -side*0.65 : -stride*side*0.48);
    ell(0,-0.5,9.1,6.4,coat(0,-1,8,paw,H.arm?'#281d31':shade),edge,1.8);
    if(air && side>0) {
      ell(2,0,4.6,3.3,H.arm?'#aa5d46':'#f99b94');
      for(const i of [-1,0,1]) ell(i*2.7+1,-3.7,1,1,'#ffa49e');
    }
    ctx.restore();
  };
  foot(-1);
  ctx.save(); ctx.translate(0,bob);
  const arm = side => {
    ctx.save(); ctx.translate(side*10,-23);
    if(thinking&&side<0){ctx.translate(4,6);ctx.rotate(-1.24);}
    else if(action==='cheer')ctx.rotate(-side*(1.1+pose[4]*1.28));
    else if(swimming)ctx.rotate(side*pose[4]*1.85);
    else if(pose&&!air)ctx.rotate(-side*.35+pose[4]*1.38);
    else ctx.rotate(side*(leaf ? -2.52 : air ? -1.55+clamp(vy*0.045,-0.6,0.6) : -0.34+stride*1.12));
    ell(0,5,5.8,9.2,coat(0,4,8,paw,H.arm?'#1b162c':shade),edge,1.6);
    ctx.restore();
  };
  arm(1);
  ell(0,-17,15.6,15.5,coat(0,-17,14),edge,2.1);
  ell(4,-15,10,10,coat(4,-15,11,H.belly,'#d3a9ae'));
  // Split fluttering ends, with a bright stripe woven through the collar.
  const len=23+run*15+(air?8:0), tip=-(pose?.[8]||0)+Math.sin(t*0.22)*4 + clamp(-vy,-8,8)+3;
  for(let i=1;i>=0;i--) {
    const end=-len+5*i, dy=tip+7*i;
    ctx.save(); ctx.translate(-9,-28); ctx.beginPath(); ctx.moveTo(0,-4);
    ctx.bezierCurveTo(-12,1,-19,-11,end,dy-5);
    ctx.lineTo(end+1,dy+4);
    ctx.bezierCurveTo(-16,dy-5,-9,8,0,4); ctx.closePath();
    ctx.fillStyle=scarf; ctx.fill(); ctx.strokeStyle=edge; ctx.lineWidth=1.7; ctx.stroke();
    ctx.clip(); ctx.fillStyle=i?'rgba(22,17,77,.25)':'rgba(255,255,255,.48)';
    ctx.fillRect(i?-55:end+4,-30,i?60:3,60);
    ctx.restore();
  }
  arm(-1);
  ell(1,-27.5,17.7,7,scarf,edge,2);
  ell(-4,-24,8,1.2,'rgba(255,255,255,.5)');
  ctx.translate(2,-44);
  ctx.rotate((pose?.[6]||0)+(glide ? .06*Math.sin(t*.25):-lean*(swimming ? .86:.45)+.04*Math.sin(t*.06)));
  for(const side of [-1,1]) {
    ctx.save(); ctx.translate(side*10,-10);
    const flap=glide?1.26+0.36*Math.sin(t*0.66):0.27+Math.sin(t*0.088)*0.07;
    ctx.rotate((pose?.[7]||0)*(side===1?1:.55)+(thinking?side*.13:0)+side*flap+(glide?0:-run*0.63+clamp(vy*0.042,-0.58,0.27)+0.11*stride));
    if(H.ears==='long') {
      ell(0,-13,7.8,17,coat(0,-14,13),edge,2.1);
      ell(0,-14,4.5,12,lg(-4,0,4,0,'#e97493','#ffb6bc','#ffdee1'));
    } else if(H.patch) {
      ell(side*4,-4,9,9,coat(0,-3,9,H.dark,'#170f29'),edge,1.9);
      ell(side*4,-4,5.1,5.4,'#925568');
    } else {
      ctx.scale(side,1);
      ctx.beginPath(); ctx.moveTo(-9,-1); ctx.quadraticCurveTo(-1,-18,8,H.tall?-21:-17);
      ctx.quadraticCurveTo(14,-11,10,5); ctx.closePath();
      ctx.fillStyle=coat(0,-8,14); ctx.fill(); ctx.strokeStyle=edge; ctx.lineWidth=2.2; ctx.stroke();
      ctx.save(); ctx.clip(); if(H.tall) ell(9,-21,8,7,'#573038'); ctx.restore();
      ctx.beginPath(); ctx.moveTo(-5,-3); ctx.lineTo(7,-13); ctx.lineTo(8,1); ctx.closePath();
      ctx.fillStyle='#ffac9c'; ctx.fill();
    }
    ctx.restore();
  }
  // Rounded cheeks and three-quarter face. Both eyes stay visible when running.
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-22,1);
  ctx.bezierCurveTo(-22,-12,-13,-19,0,-19); ctx.bezierCurveTo(14,-19,22,-10,22,2);
  ctx.bezierCurveTo(25,21,-26,22,-22,1); ctx.closePath();
  ctx.fillStyle=coat(0,-3,18); ctx.fill(); ctx.strokeStyle=edge; ctx.lineWidth=2.1; ctx.stroke();
  ctx.clip();
  if(H.mark) {
    for(let i=-1;i<=1;i++) ell(i*6+4,-17,2.4,7-Math.abs(i)*1.8,'#6176a2');
    ell(-19,1,5,1.6,H.mark); ell(-19,-4,6,1.5,H.mark);
  }
  if(H.tall || H.mark) {
    ell(7,11,23,9,cream); ell(7,6,8,6,cream);
  }
  ctx.restore();
  const look = o.portrait ? 0 : 4.8;
  for(const side of [-1,1]) {
    const ex=look+side*8.7, ey=thinking?-4:-2, r=side===1&&!o.portrait?3.6:4.1;
    if(H.patch) {
      ctx.save(); ctx.translate(ex,ey); ctx.rotate(-0.45*side);
      ell(0,0,r+2.6,7.5,'#372f44'); ctx.restore();
    }
    ell(ex+side*1.25,5.2,4.6,2.35,'rgba(255,107,134,.56)');
    if(hurt || joy || (t+37)%190>183) {
      ctx.strokeStyle=H.patch?'#fff':'#412036'; ctx.lineWidth=2.2; ctx.beginPath();
      ctx.moveTo(ex-3.2,0); ctx.quadraticCurveTo(ex,hurt?4:joy?-6:0,ex+3.2,0); ctx.stroke();
    } else {
      ell(ex,ey,r+0.8,5.7,'#fff');
      ell(ex+0.45,ey,r,5.2,lg(0,-6,0,4,'#1f1627','#2e1930',H.mark?'#3184af':'#9a4c20'),'#361d2c',0.9);
      ell(ex+0.55,ey-0.4,r*0.76,3.8,'#241529');
      ell(ex-0.6,ey-2,1.55,1.55,'#fff'); ell(ex+1.9,ey+1.4,0.83,0.83,'#fff');
    }
  }
  const nx=look*1.4;
  ell(nx,1.7,2.5,1.75,H.patch||H.tall?'#372238':'#ed6e82'); ell(nx-0.5,1,0.85,0.42,'#fff');
  if (joy || (air&&!hurt)) {
    ell(nx,6.4,3.8,3.65,'#691d36'); ell(nx,8.3,2.7,1.5,'#ff8588');
    if(H.ears==='long') {ctx.fillStyle='#fff'; ctx.fillRect(nx-1.6,3,3.2,2);}
  } else {
    ctx.strokeStyle='#54283a'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.moveTo(nx-3.4,5.1);
    ctx.quadraticCurveTo(nx,hurt?2.1:9.5,nx+3.3,5); ctx.stroke();
  }
  if(thinking){
    ell(-6,13,5.2,5,coat(-6,13,6,paw),edge,1.4);
    ell(-32,-26,2,2,'#fff',edge,1);
    ell(-39,-36,10,11,'#fff',edge,1.5);cardText('?',-39,-35,15,edge);
  }
  if(swimming){
    for(const i of [-1,1])ell(look+i*8.7,-2,8.6,9,'#62e9ff44','#167498',2.3);
    ell(look-10,-6,3,1.3,'#ffffffbd');
  }
  if(leaf) {
    ctx.translate(1,-39); ctx.rotate(Math.sin(t*0.19)*0.12);
    ctx.beginPath(); ctx.moveTo(-40,4); ctx.quadraticCurveTo(-8,-27,38,2);
    ctx.quadraticCurveTo(19,1,0,9); ctx.quadraticCurveTo(-18,2,-40,4); ctx.closePath();
    ctx.fillStyle=lg(0,-12,0,9,lighten(H.leaf[0],0.56),...H.leaf); ctx.fill();
    ctx.lineWidth=2.2; ctx.strokeStyle=edge; ctx.stroke();
    ctx.strokeStyle='#fffab5'; ctx.lineWidth=1.5;
    for(const dx of [-23,0,23]) {ctx.beginPath();ctx.moveTo(0,6);ctx.lineTo(dx,-7+Math.abs(dx)/4);ctx.stroke();}
  }
  ctx.restore(); foot(1); ctx.restore();
}

// ---- critters ----
function foeFace(dir, y, ink, angry = true) {
  ell(-6.5 + dir * 1.5, y, 5, 6, '#ffffff', ink, 1.6); ell(6.5 + dir * 1.5, y, 5, 6, '#ffffff', ink, 1.6);
  ell(-6.5 + dir * 3.2, y + 1, 2.3, 3, '#2d1b14'); ell(6.5 + dir * 3.2, y + 1, 2.3, 3, '#2d1b14');
  ell(-6.5 + dir * 3.8, y - 0.4, 0.8, 0.8, '#ffffff'); ell(6.5 + dir * 3.8, y - 0.4, 0.8, 0.8, '#ffffff');
  if (angry) { ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12 + dir, y - 9); ctx.lineTo(-3 + dir, y - 5.5); ctx.moveTo(12 + dir, y - 9); ctx.lineTo(3 + dir, y - 5.5); ctx.stroke(); }
}
function drawEnemy(en) {
  const P = THEMES[lv.theme], cx = en.x + en.w / 2, dir = Math.sign(en.vx) || -1;
  if (!en.dead) drawShadow(cx, en.y + en.h, en.kind === 'fly' ? 13 : 17);
  ctx.save(); ctx.translate(cx, en.y + en.h);
  if (en.dead) { const k = Math.min(1, en.deadT / 6); ctx.globalAlpha = Math.max(0, 1 - en.deadT / 40); if (en.zap) { ctx.translate(0, -en.deadT * 3); ctx.rotate(en.deadT * 0.3); } else ctx.scale(1 + k * 0.45, 1 - k * 0.72); }
  if (en.kind === 'fly') {
    const ink = '#5a3a12', fl = Math.sin(time * 0.9) * 0.7;
    ctx.translate(0, -14);
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 5, -9); ctx.rotate(s * (0.5 + fl * 0.5)); ell(s * 9, -3, 11, 6, 'rgba(255,255,255,.85)', 'rgba(90,58,18,.6)', 1.5); ctx.restore(); }
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 16, 13.5, 0, 0, TAU); ctx.fillStyle = lg(0, -14, 0, 14, '#ffe06b', '#ffb52e'); ctx.fill(); ctx.clip();
    ctx.fillStyle = '#6b4416'; ctx.fillRect(-dir * 3 - 2.5, -15, 5, 30); ctx.fillRect(-dir * 11 - 2.5, -15, 5, 30); ell(-5, -8, 7, 3.5, 'rgba(255,255,255,.4)'); ctx.restore();
    ell(0, 0, 16, 13.5, null, ink);
    ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(dir * 6, -12); ctx.quadraticCurveTo(dir * 9, -20, dir * 13, -19); ctx.stroke(); ell(dir * 13.5, -19, 2, 2, ink);
    ctx.translate(dir * 5, 0); ctx.scale(0.8, 0.8); foeFace(dir, -2, ink, true);
  } else if (en.kind === 'hop') {
    const ink = '#1f5a3a', st = en.onGround ? (en.t < 14 ? -0.22 * (1 - en.t / 14) : 0) : clamp(-en.vy * 0.025, -0.1, 0.25);
    ctx.scale(1 - st * 0.6, 1 + st);
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 13, -4); ctx.rotate(s * (en.onGround ? 0.2 : 0.9)); ell(0, 0, 8, 4.5, '#3fae72', ink, 2); ctx.restore(); }
    ell(0, -13, 18.5, 13, lg(0, -26, 0, 0, '#8be8a6', '#4cc47c'), ink); ell(0, -8, 11, 6.5, '#e2ffd9');
    ell(-9, -25, 7.5, 7.5, '#6fdc92', ink, 2.2); ell(9, -25, 7.5, 7.5, '#6fdc92', ink, 2.2);
    ell(-9 + dir, -25.5, 4.6, 5, '#ffffff', ink, 1.4); ell(9 + dir, -25.5, 4.6, 5, '#ffffff', ink, 1.4);
    ell(-9 + dir * 2.6, -25, 2.2, 2.8, '#2d1b14'); ell(9 + dir * 2.6, -25, 2.2, 2.8, '#2d1b14');
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8, -13); ctx.quadraticCurveTo(0, -10, 8, -13); ctx.stroke();
    ell(-13, -13, 3, 2, 'rgba(255,140,160,.6)'); ell(13, -13, 3, 2, 'rgba(255,140,160,.6)');
  } else {
    if (ready('extras')) {
      const step=Math.sin(en.t + time*0.24);
      ctx.rotate(step*0.12);
      detail(2,0,-22-Math.abs(step)*2,47,49);
      ctx.restore(); return;
    }
    const c = P.foe, ink = darken(c, 0.62), step = Math.sin(time * 0.3 + en.x * 0.07);
    ell(-9 + step * 3.5, -2.5, 6.5, 4, darken(c, 0.35), ink, 2); ell(9 - step * 3.5, -2.5, 6.5, 4, darken(c, 0.35), ink, 2);
    ctx.save(); ctx.translate(0, -29 - Math.abs(step)); ctx.rotate(Math.sin(time * 0.13 + en.x) * 0.3); ctx.strokeStyle = '#2f7d3a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -6); ctx.stroke(); ctx.rotate(0.6); ell(5, -7, 6.5, 3.6, '#69c95f', '#2f7d3a', 1.5); ctx.restore();
    const by = -16 - Math.abs(step) * 1.4;
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, by, 19.5 + step * 0.5, 15 - step * 0.5, 0, 0, TAU); ctx.fillStyle = lg(0, by - 15, 0, by + 15, lighten(c, 0.3), c, darken(c, 0.18)); ctx.fill(); ctx.clip(); ell(-7, by - 9, 8, 4.5, 'rgba(255,255,255,.35)'); ell(0, by + 13, 14, 6, 'rgba(255,255,255,.22)'); ctx.restore();
    ell(0, by, 19.5 + step * 0.5, 15 - step * 0.5, null, ink);
    foeFace(dir, by - 1, ink, true);
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(dir * 2, by + 11, 4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ell(-13, by + 5, 3, 2, 'rgba(255,255,255,.3)'); ell(13, by + 5, 3, 2, 'rgba(255,255,255,.3)');
  }
  ctx.restore();
}

// ---- pickups ----
function carrotArt() {
  for (const [dx, rot, c] of [[-4.5, -0.45, '#58b84e'], [4.5, 0.45, '#58b84e'], [0, 0, '#7ed35f']]) { ctx.save(); ctx.translate(dx, -9); ctx.rotate(rot); ell(0, -6, 3.5, 7.5, c, '#2f7d3a', 1.5); ctx.restore(); }
  ctx.beginPath(); ctx.moveTo(-8.5, -6); ctx.quadraticCurveTo(0, -11.5, 8.5, -6); ctx.quadraticCurveTo(7.5, 7, 0.5, 16.5); ctx.quadraticCurveTo(-7.5, 7, -8.5, -6); ctx.closePath();
  ctx.fillStyle = lg(-9, 0, 9, 0, '#ffb650', '#ff8f24', '#f06a0a'); ctx.fill(); ctx.strokeStyle = '#a8440a'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = '#d2570a'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(1, -2); ctx.lineTo(5.5, -2.6); ctx.moveTo(-4.5, 3.5); ctx.lineTo(-1, 3.2); ctx.moveTo(0.5, 8); ctx.lineTo(3, 7.6); ctx.stroke();
  ctx.save(); ctx.translate(-4, -2.5); ctx.rotate(0.15); ell(0, 0, 1.7, 4.2, 'rgba(255,255,255,.6)'); ctx.restore();
}
const carrotSprite = () => sprite('carrot', 30, 46, () => { ctx.translate(15, 26); carrotArt(); });
function blitCarrot(cx, cy) { if (prop(0,cx,cy-3,26,41)) return; const s = carrotSprite(); ctx.drawImage(s.c, cx - 15, cy - 26, s.w, s.h); }
function drawCarrot(cx, cy) {
  const ph = cx * 0.013, y = cy + Math.sin(time * 0.08 + ph) * 3;
  ctx.save(); ctx.translate(cx, y); glow(0, 0, 25, '#fffbc2', 0.7); ctx.rotate(0.22 + Math.sin(time * 0.05 + ph) * 0.15); blitCarrot(0, 0); ctx.restore();
  const tw = (time + Math.floor(cx)) % 110; if (tw < 16) twinkle(cx + 7, y - 6, 7 * Math.sin(tw / 16 * Math.PI), '#ffffff', 0.95);
}
function cloverArt(r) {
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = Math.max(2, r * 0.2); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, r * 0.2); ctx.quadraticCurveTo(r * 0.1, r * 0.9, r * 0.55, r * 1.25); ctx.stroke();
  for (let k = 0; k < 4; k++) {
    ctx.save(); ctx.rotate(k * Math.PI / 2 + Math.PI / 4); heartPath(0, -r * 0.58, r * 0.5);
    ctx.fillStyle = lg(0, -r, 0, 0, '#9be87f', '#43b548'); ctx.fill(); ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = Math.max(1.4, r * 0.13); ctx.lineJoin = 'round'; ctx.stroke();
    ell(-r * 0.18, -r * 0.72, r * 0.12, r * 0.09, 'rgba(255,255,255,.7)'); ctx.restore();
  }
  ell(0, 0, r * 0.16, r * 0.16, '#d9ffcf');
}
function drawClover(x, y, r, alpha = 1, still = false) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y + (still ? 0 : Math.sin(time * 0.07 + x) * 3));
  if (!still) {
    glow(0, 0, r * 2.6, '#c9ff9a', 0.7);
    ctx.save(); ctx.rotate(time * 0.02); ctx.fillStyle = 'rgba(255,255,220,.35)'; for (let k = 0; k < 8; k++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(-2.5, -r * 1.2); ctx.lineTo(0, -r * 2.1); ctx.lineTo(2.5, -r * 1.2); ctx.fill(); } ctx.restore();
    ctx.rotate(Math.sin(time * 0.04 + x) * 0.15);
  }
  if (!prop(2,0,0,r*2.5,r*2.65)) cloverArt(r); ctx.restore();
}

// ---- props ----
function drawShroom(m) {
  const sq = m.t > 0 ? Math.sin(m.t / 14 * Math.PI) * 0.35 : 0;
  ctx.save(); ctx.translate(m.x, m.y); ctx.scale(1 + sq * 0.5, 1 - sq);
  if (!prop(3,0,-21,64,48)) {
  rr(-11, -24, 22, 25, 6); ctx.fillStyle = lg(-11, 0, 11, 0, '#fff7e8', '#ffe9cc'); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ell(-4.5, -10, 1.7, 2.3, '#2d1b14'); ell(4.5, -10, 1.7, 2.3, '#2d1b14'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -8, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ell(-8, -7, 2.4, 1.5, 'rgba(255,128,165,.5)'); ell(8, -7, 2.4, 1.5, 'rgba(255,128,165,.5)');
  ctx.beginPath(); ctx.ellipse(0, -20, 30, 23, 0, Math.PI, 0); ctx.quadraticCurveTo(0, -12, -30, -20); ctx.closePath();
  ctx.fillStyle = lg(0, -43, 0, -16, '#6be3ee', '#18b6cc', '#0f98b0'); ctx.fill(); ctx.strokeStyle = '#0b5f70'; ctx.lineWidth = 2.6; ctx.stroke();
  ell(-14, -28, 4.5, 4, '#fff8c4'); ell(3, -35, 5.5, 4.6, '#fff8c4'); ell(17, -26, 3.8, 3.4, '#fff8c4'); ell(-8, -37, 7, 2.6, 'rgba(255,255,255,.45)');
  }
  ctx.restore();
  const a = (time % 50) / 50;
  ctx.save(); ctx.globalAlpha = 1 - a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(m.x - 9, m.y - 56 - a * 26); ctx.lineTo(m.x, m.y - 65 - a * 26); ctx.lineTo(m.x + 9, m.y - 56 - a * 26); ctx.stroke(); ctx.restore();
}
function drawFluff(f) {
  let sc = 1; if (f.pop > 0) { if (f.pop > 30) return; sc = 1 - f.pop / 30; }
  ctx.save(); ctx.translate(f.x, f.y0 + Math.sin(time * 0.05 + f.ph) * 8); ctx.scale(sc, sc);
  glow(0, 0, 44, '#ffffff', 0.5);
  ctx.strokeStyle = 'rgba(160,140,90,.8)'; ctx.lineWidth = 1.5;
  for (let k = 0; k < 14; k++) {
    const a = k * TAU / 14 + time * 0.01, rad = k % 2 ? 24 : 19, x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke(); ell(x, y, 4.6, 4.6, '#ffffff', 'rgba(160,140,90,.7)', 1.2);
  }
  ell(0, 0, 11.5, 11.5, lg(0, -11, 0, 11, '#fffbd6', '#ffe58a'), '#a8862c', 2);
  ell(-3.6, -1.5, 1.5, 2.1, '#4a342a'); ell(3.6, -1.5, 1.5, 2.1, '#4a342a');
  ctx.strokeStyle = '#4a342a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 1.5, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
}
function drawBell(b) {
  const gx = b.x - 34, top = b.y - 56, gy = GY * T;
  ctx.fillStyle = lg(gx - 4, 0, gx + 5, 0, '#b88a5c', '#8a5d36'); rr(gx - 4, top, 9, gy - top + 2, 3); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  rr(gx - 4, top, 44, 9, 4); ctx.fillStyle = '#a57345'; ctx.fill(); ctx.stroke();
  ell(gx + 0.5, gy - 1, 11, 4, '#7a5230', INK, 1.6);
  if (!b.rung) glow(b.x, b.y - 18, 64 + Math.sin(time * 0.08) * 6, '#fff3a6', 0.75);
  ctx.save(); ctx.translate(b.x, top + 8);
  ctx.rotate(b.rung ? Math.sin(time * 0.5) * b.swing * 0.008 : Math.sin(time * 0.06) * 0.12);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.stroke();
  if (b.rung || !prop(4,0,33,64,65)) {
  ell(0, 55, 5.5, 5.5, b.rung ? '#b0bec5' : '#ffd54f', INK, 2);
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.bezierCurveTo(-18, 16, -15, 40, -25, 50); ctx.lineTo(25, 50); ctx.bezierCurveTo(15, 40, 18, 16, 6, 12); ctx.closePath();
  ctx.save(); ctx.clip();
  RAINBOW.forEach((c, i) => { ctx.fillStyle = b.rung ? (i % 2 ? '#cfd8dc' : '#eceff1') : c; ctx.fillRect(-27, 12 + i * 6.4, 54, 7.4); });
  ctx.fillStyle = 'rgba(255,255,255,.38)'; ctx.beginPath(); ctx.ellipse(-8, 30, 4.5, 15, 0.2, 0, TAU); ctx.fill(); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  }
  ctx.restore();
  if (!b.rung) for (let k = 0; k < 4; k++) { const a = time * 0.05 + k * TAU / 4, r = 44 + Math.sin(time * 0.1 + k) * 6; twinkle(b.x + Math.cos(a) * r, b.y - 16 + Math.sin(a) * r * 0.7, 8, '#fffbe0', 0.95); }
}
// checkpoint: a sunflower that blooms when the bunny reaches it
function drawCheckpoint(cp) {
  const x = (cp.x + 0.5) * T, y = GY * T, on = cp.on, sw = Math.sin(time * 0.05 + cp.x) * 0.06;
  const k = on ? Math.min(1, (cp.t || 0) / 20) : 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  if (k && ready('props')) {
    const h=64 + 17*k + 14*Math.sin(Math.PI*k);
    glow(0,-53,50,'#ffdb54',0.55);
    prop(5,0,2-h/2,45+k*22,h); ctx.restore(); return;
  }
  ctx.strokeStyle = '#3f9b3f'; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(5, -30, 0, -62); ctx.stroke();
  ctx.save(); ctx.translate(2, -24); ctx.rotate(-0.5); ell(9, 0, 10, 4.6, '#5fc35a', '#2f7d3a', 1.6); ctx.restore();
  ctx.save(); ctx.translate(2, -36); ctx.rotate(0.5 + Math.PI); ell(9, 0, 9, 4.2, '#5fc35a', '#2f7d3a', 1.6); ctx.restore();
  ctx.translate(0, -64);
  if (k > 0) {
    glow(0, 0, 44, '#fff3a6', 0.6 * k);
    ctx.save(); ctx.rotate(time * 0.01); ctx.scale(k * (1 + Math.max(0, 1 - (cp.t || 0) / 30) * 0.3), k * (1 + Math.max(0, 1 - (cp.t || 0) / 30) * 0.3));
    for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ell(0, -15, 4.6, 8.5, i % 2 ? '#ffd23f' : '#ffb81f', '#a86a00', 1.2); }
    ctx.restore();
    ell(0, 0, 10.5, 10.5, lg(0, -10, 0, 10, '#c98a3c', '#9a5f1e'), '#6b3f10', 1.8);
    ell(-3.4, -1.5, 1.3, 1.8, '#2d1b14'); ell(3.4, -1.5, 1.3, 1.8, '#2d1b14'); ctx.strokeStyle = '#2d1b14'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 1.5, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else {
    ell(0, 0, 7.5, 9.5, '#6fca5f', '#2f7d3a', 1.8); ctx.strokeStyle = '#2f7d3a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 8); ctx.stroke();
  }
  ctx.restore();
}
// the Carrot Cottage at the end of every level
function drawGoal() {
  const x = (lv.goal.x + 0.5) * T, y = GY * T, open = lv.goal.open || 0;
  if (ready('extras')) {
    const cx=x-20;
    for(let i=0;i<4;i++) {
      const phase=(time*0.009+i*0.25)%1;
      ctx.globalAlpha=(1-phase)*0.54;
      ell(cx+63+phase*35,y-201-phase*93,7+phase*12,8+phase*13,'#fff7f6');
    }
    ctx.globalAlpha=1;
    prop(6,cx-106,y-33,111,88); prop(6,cx+104,y-32,105,85);
    detail(0,cx-2,y-142,244,309);
    glow(cx,y-146,39,'#ffe183',0.44+0.15*Math.sin(time*0.09));
    if(open>0) {
      ctx.save();
      ctx.beginPath(); ctx.arc(cx,y-53,30,Math.PI,0); ctx.lineTo(cx+30,y); ctx.lineTo(cx-30,y); ctx.closePath();
      ctx.clip();
      ctx.fillStyle=rg(cx,y-34,4,52,'#fffef1','#ffd85c','#ffa330');
      ctx.fillRect(cx-30,y-85,60*open,88); ctx.restore();
      glow(cx,y-36,80,'#ffea77',open*0.6);
      for(let i=0;i<6;i++) twinkle(cx+Math.cos(i*5.4)*32,y-(time*0.6+i*13)%83,5,'#fffbe2',open);
    }
    return;
  }
  pBush(x - 122, y + 5, 1.5, '#4cae41'); pBush(x + 126, y + 5, 1.25, '#4cae41');
  for (let k = 0; k < 3; k++) { const a = ((time * 0.012 + k / 3) % 1), sx = x + 56 + Math.sin(a * 6 + k) * 8; ctx.globalAlpha = (1 - a) * 0.8; ell(sx, y - 190 - a * 70, 9 + a * 13, 8 + a * 11, '#ffffff'); } ctx.globalAlpha = 1;
  rr(x + 47, y - 190, 20, 44, 4); ctx.fillStyle = '#c96a3a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke(); rr(x + 43, y - 196, 28, 10, 4); ctx.fillStyle = '#e08a55'; ctx.fill(); ctx.stroke();
  // leafy roof
  for (const [dx, rot, len, c] of [[-34, -1.05, 74, '#3f9b3f'], [34, 1.05, 74, '#3f9b3f'], [-16, -0.5, 92, '#58b84e'], [16, 0.5, 92, '#58b84e'], [0, 0, 104, '#7ed35f']]) {
    ctx.save(); ctx.translate(x + dx * 0.4, y - 150); ctx.rotate(rot + Math.sin(time * 0.03 + dx) * 0.03); ell(0, -len / 2, 17, len / 2, c, '#256b2c', 2.6);
    ctx.strokeStyle = 'rgba(37,107,44,.55)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -len + 14); ctx.stroke(); ctx.restore();
  }
  // carrot body
  ctx.beginPath(); ctx.moveTo(x - 74, y + 2); ctx.bezierCurveTo(x - 104, y - 74, x - 86, y - 152, x, y - 160); ctx.bezierCurveTo(x + 86, y - 152, x + 104, y - 74, x + 74, y + 2); ctx.closePath();
  ctx.fillStyle = lg(x - 95, 0, x + 95, 0, '#ffbd66', '#ff9836', '#ef6f10'); ctx.fill(); ctx.strokeStyle = '#9c400a'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.save(); ctx.clip(); ell(x - 44, y - 112, 16, 40, 'rgba(255,255,255,.3)'); ctx.restore();
  ctx.strokeStyle = 'rgba(190,80,10,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
  ctx.moveTo(x - 62, y - 126); ctx.lineTo(x - 34, y - 129); ctx.moveTo(x + 46, y - 60); ctx.lineTo(x + 74, y - 62); ctx.moveTo(x - 80, y - 44); ctx.lineTo(x - 56, y - 46); ctx.moveTo(x + 20, y - 142); ctx.lineTo(x + 44, y - 140); ctx.stroke();
  // window
  glow(x + 40, y - 98, 46, '#ffe27a', 0.55 + 0.15 * Math.sin(time * 0.07));
  ell(x + 40, y - 98, 19, 19, rg(x + 40, y - 98, 2, 19, '#fffbe0', '#ffd24d'), '#7a3d12', 4);
  ctx.strokeStyle = '#7a3d12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 40, y - 116); ctx.lineTo(x + 40, y - 80); ctx.moveTo(x + 22, y - 98); ctx.lineTo(x + 58, y - 98); ctx.stroke();
  rr(x + 18, y - 79, 44, 8, 3); ctx.fillStyle = '#c98a4c'; ctx.fill(); ctx.strokeStyle = '#7a3d12'; ctx.lineWidth = 2; ctx.stroke();
  for (const dx of [26, 40, 54]) ell(x + dx, y - 84, 4.5, 4.5, dx === 40 ? '#ff8fb1' : '#ffd54f', 'rgba(74,52,42,.5)', 1);
  // door
  const door = () => { ctx.beginPath(); ctx.moveTo(x - 46, y + 1); ctx.lineTo(x - 46, y - 46); ctx.arc(x - 20, y - 46, 26, Math.PI, 0); ctx.lineTo(x + 6, y + 1); ctx.closePath(); };
  door(); ctx.fillStyle = open > 0 ? rg(x - 20, y - 30, 4, 60, '#fff3b0', '#ffb84d') : lg(x - 46, 0, x + 6, 0, '#c98445', '#99552a'); ctx.fill(); ctx.strokeStyle = '#6b3414'; ctx.lineWidth = 4; ctx.stroke();
  if (open <= 0) {
    ctx.strokeStyle = 'rgba(107,52,20,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 29, y - 68); ctx.lineTo(x - 29, y); ctx.moveTo(x - 11, y - 68); ctx.lineTo(x - 11, y); ctx.stroke();
    ell(x - 4, y - 30, 3.6, 3.6, '#ffd54f', '#7a4b0c', 1.5); heartPath(x - 20, y - 54, 7); ctx.fillStyle = '#ffe9a8'; ctx.fill(); ctx.strokeStyle = '#6b3414'; ctx.lineWidth = 2; ctx.stroke();
  } else { ctx.save(); door(); ctx.clip(); ctx.fillStyle = '#99552a'; ctx.fillRect(x - 46, y - 76, 52 * (1 - open) * 0.5 + 6, 80); ctx.restore(); }
  rr(x - 56, y - 3, 72, 8, 4); ctx.fillStyle = '#d9c7b0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  // mailbox
  ctx.fillStyle = '#8a5d36'; ctx.fillRect(x - 112, y - 44, 6, 46); rr(x - 126, y - 62, 34, 22, 8); ctx.fillStyle = '#ff6b6b'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffd54f'; ctx.fillRect(x - 96, y - 70, 4, 14); ctx.fillRect(x - 96, y - 70, 11, 7);
  // carrot signpost
  ctx.fillStyle = '#8a5d36'; ctx.fillRect(x + 104, y - 62, 6, 64); rr(x + 84, y - 92, 46, 36, 8); ctx.fillStyle = '#fff3e0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.save(); ctx.translate(x + 107, y - 73); ctx.scale(0.72, 0.72); blitCarrot(0, 0); ctx.restore();
}
// moving platform: a plank carried by two little leaf wings
function drawMover(m) {
  if(m.car){
    ctx.save();ctx.translate(m.x,m.y);
    const border='#623043';
    paper(0,0,120,16,7,lg(0,0,0,16,'#ffcf6b','#dd5e2f'),border,2.5);
    paper(5,14,110,32,9,lg(0,14,0,46,'#e76339','#ae2343'),border);
    for(let i=0;i<4;i++) paper(12+i*25,18,20,18,5,lg(0,18,0,36,'#60adc9','#fffadb'),'#ffcf6d');
    paper(2,39,116,6,3,'#ffd365',border);
    for(const x of [23,97]){
      ell(x,50,10,10,'#313760',border,2);ell(x,50,6,6,'#ffbf61');
      ell(x+4*Math.cos(m.x/11),50+4*Math.sin(m.x/11),2,2,border);
    }
    ctx.restore();return;
  }
  const fl = Math.sin(time * 0.5) * 0.35;
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(m.x + m.w / 2 + s * (m.w / 2 - 2), m.y + 6); ctx.rotate(s * (0.2 + fl)); ell(s * 13, -3, 14, 6.5, '#8be07a', '#2f7d3a', 1.8); ctx.restore(); }
  ctx.fillStyle = 'rgba(30,15,50,.2)'; rr(m.x + 2, m.y + 5, m.w - 4, 18, 8); ctx.fill();
  rr(m.x, m.y, m.w, 18, 8); ctx.fillStyle = lg(0, m.y, 0, m.y + 18, '#ffe2a6', '#d99a4e'); ctx.fill(); ctx.strokeStyle = '#7a4d22'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(m.x + 8, m.y + 3, m.w - 16, 3, 1.5); ctx.fill();
  for (let i = 1; i < 4; i++) ell(m.x + m.w * i / 4, m.y + 11, 1.8, 1.8, '#7a4d22');
}
// Professor Hoot, the quiz owl that guards the last door
function drawOwl(o) {
  const hov = Math.sin(time * 0.06) * 6, hit = o.hit > 0 ? o.hit / 40 : 0, dizzy = o.hp <= 0;
  ctx.save(); ctx.translate(o.x + (hit ? Math.sin(time * 1.3) * 6 * hit : 0), o.y + hov + (dizzy ? Math.min(60, o.out * 1.2) : 0));
  if (dizzy) ctx.rotate(Math.sin(time * 0.2) * 0.25); else if (hit) ctx.rotate(Math.sin(time * 0.9) * 0.3 * hit);
  if(ready('extras')) {
    glow(0,0,93,'#ffe389',0.5);
    detail(1,0,-4,156,128);
    if(hit>0 || dizzy) {
      for (let i=0; i<3; i++) {
        const a=i*TAU/3 + time*0.09;
        prop(8,Math.cos(a)*52,-57+Math.sin(a)*12,21,21);
      }
    } else twinkle(-27,-14,6,'#fff', Math.max(0, Math.sin(time*0.07)));
    ctx.restore();
    if (!dizzy && !activeCh?.showHint) for(let i=0;i<o.max;i++) {
      const sx=o.x+(i-1)*30, sy=o.y-91+hov*0.4;
      if (i<o.hp) prop(8,sx,sy,29,29);
      else ell(sx,sy,10,10,'#332554aa','#ffedcb',1.5);
    }
    return;
  }
  const ink = '#4a2f1c', fl = Math.sin(time * 0.35) * 0.5;
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 34, -6); ctx.rotate(s * (0.5 + fl * (dizzy ? 0.2 : 1))); ell(s * 20, 0, 26, 13, '#b97a45', ink, 2.6); ell(s * 24, 3, 15, 6, '#9a5f30'); ctx.restore(); }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 14, -40); ctx.lineTo(s * 32, -62); ctx.lineTo(s * 34, -34); ctx.closePath(); ctx.fillStyle = '#b97a45'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke(); }
  ell(0, 0, 42, 46, lg(0, -46, 0, 46, '#dba066', '#b97a45'), ink, 3);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 42, 46, 0, 0, TAU); ctx.clip(); ell(0, 22, 28, 30, '#fff1d6');
  ctx.strokeStyle = '#e0c49a'; ctx.lineWidth = 2; for (let r = 0; r < 3; r++) for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(k * 11 + (r % 2 ? 5 : 0), 8 + r * 11, 5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); } ctx.restore();
  for (const s of [-1, 1]) {
    ell(s * 16, -14, 15.5, 15.5, '#ffffff', '#f5b82e', 3.4);
    if (dizzy || hit > 0.3) { ctx.strokeStyle = '#2d1b14'; ctx.lineWidth = 2.2; ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) { const rr2 = a * 0.9, px = s * 16 + Math.cos(a + time * 0.3) * rr2, py = -14 + Math.sin(a + time * 0.3) * rr2; a ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
    else { const look = clamp((player.x - o.x) / 200, -1, 1); ell(s * 16 + look * 5, -12, 6, 7, '#2d1b14'); ell(s * 16 + look * 5 + 2, -14.5, 2, 2, '#ffffff'); if ((time + 60) % 170 > 163) { ell(s * 16, -14, 14, 14, '#dba066'); } }
  }
  ctx.strokeStyle = '#f5b82e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-2, -15); ctx.lineTo(2, -15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(6, -2); ctx.lineTo(0, 9); ctx.closePath(); ctx.fillStyle = '#ff9f1c'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  for (const s of [-1, 1]) { ell(s * 12, 46, 9, 5, '#ff9f1c', ink, 2); }
  // mortarboard
  ctx.save(); ctx.translate(0, -47); ctx.rotate(-0.08);
  rr(-17, -6, 34, 12, 3); ctx.fillStyle = '#2b2a55'; ctx.fill(); ctx.strokeStyle = '#17163a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(0, -19); ctx.lineTo(34, -8); ctx.lineTo(0, 2); ctx.closePath(); ctx.fillStyle = '#3a3972'; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(22, -6, 26 + Math.sin(time * 0.1) * 3, 10); ctx.stroke(); ell(26 + Math.sin(time * 0.1) * 3, 12, 3.4, 4.6, '#ffd54f');
  ctx.restore();
  ctx.restore();
  // remaining rounds: stars above the owl
  if (!dizzy) for (let i = 0; i < o.max; i++) { starPath(o.x + (i - (o.max - 1) / 2) * 26, o.y - 96 + hov * 0.4, 10); ctx.fillStyle = i < o.hp ? '#ffd54f' : 'rgba(255,255,255,.35)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke(); }
}

// ---- particles ----
function drawParticle(pt) {
  const a = Math.min(1, pt.life / 18); if (a <= 0) return;
  ctx.globalAlpha = a; ctx.fillStyle = pt.c;
  const s = pt.s * (0.5 + 0.5 * Math.min(1, pt.life / 30));
  if (pt.shape === 'star') { starPath(pt.x, pt.y, s, 5, 0.47, pt.life * 0.12); ctx.fill(); }
  else if (pt.shape === 'conf') { ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.life * 0.25); ctx.fillRect(-s / 2, -s / 4, s, s / 2 * Math.abs(Math.cos(pt.life * 0.2)) + 1); ctx.restore(); }
  else if (pt.shape === 'ring') { ctx.strokeStyle = pt.c; ctx.lineWidth = 3 * a; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.s * (1.6 - a) * 2, 0, TAU); ctx.stroke(); }
  else if (pt.shape === 'puff') { ctx.globalAlpha = a * 0.7; ctx.beginPath(); ctx.arc(pt.x, pt.y, s * (1.8 - a * 0.8), 0, TAU); ctx.fill(); }
  else if (pt.shape === 'tw') twinkle(pt.x, pt.y, s * 1.6, pt.c, 1);
  else { ctx.beginPath(); ctx.arc(pt.x, pt.y, s / 2, 0, TAU); ctx.fill(); }
}
function flower(x, y, i, k = 1) {
  const color = ['#f95a55','#ff9831','#f564a3','#9057ee','#219be8'][i];
  ctx.save(); ctx.translate(x,y); ctx.scale(k,k);
  const petal = sprite('petal'+i,54,54,() => {
    ctx.translate(27,27);
    for (let pass=0;pass<2;pass++) for(let j=0;j<7;j++) {
      ctx.rotate(TAU/7);
      if(!pass) ell(0,-14,8.6,10.4,'#fffce3','rgba(54,21,74,.5)',2.5);
      else ell(0,-14,7,9,lg(0,-23,0,-8,lighten(color,0.35),color,darken(color,0.17)));
    }
    ell(0,0,13.7,13.7,lg(0,-13,0,13,'#ffffff','#ffed9f'),darken(color,0.33),1.5);
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle='#522653';
    ctx.font='900 20px '+FONT; ctx.fillText(String(i+1),0,1);
  });
  blit(petal,-27,-27); ctx.restore();
}
function drawTrails() {
  if (cam.x < 225) prop(7,48,451,71,66);
  for (const trail of lv.trails) {
    const f = trail.flowers;
    if (trail.count===5 || f[0].x > cam.x+VW+35 || f[4].x < cam.x-40 ||
        (trail.bridge && trail.bridge.bridgeQ?.length !== 0)) continue;
    if (!trail.bridge) {
      for (let i=0; i<4; i++) {
        if (f[i].hit || f[i+1].hit) continue;
        for (let j=1; j<=3; j++) {
          const t=j/4, x=f[i].x*(1-t)+f[i+1].x*t, y=f[i].y*(1-t)+f[i+1].y*t-6*Math.sin(t*Math.PI);
          ell(x,y,3.5,3.5,'#fffdda','rgba(158,67,18,.4)',1.6);
        }
      }
    }
    f.forEach((p,i) => {
      if(p.hit) return;
      const wave=Math.sin(time*0.085-i*0.85);
      glow(p.x,p.y,41,'#ffeda2',0.68);
      flower(p.x,p.y+wave*3,i,1+0.04*wave);
      if(wave>0.4) twinkle(p.x-13,p.y-13,9*wave,'#fff');
    });
  }
}
// A short, delayed invitation. Leave a clear view of the path once play starts.
function drawGardenGuide() {
  if (run.guide<105 || run.guide>=420 || player.x>470 || run.bouquets || activeCh || event) return;
  const zh=settings.lang==='zh';
  const message = zh ? ['跳起来，收集 5 朵花！','轻轻一跳，接住小花！','跑两步，再起跳！','长按跳跃，滑过花丛！','收集 5 朵花，召唤蝴蝶！']
    : ['Jump through all 5 flowers!', 'Tap jump for a short hop!', 'Run a bit, then jump!', 'Hold jump to glide!', 'Find 5 flowers for butterflies!'];
  ctx.save();
  ctx.globalAlpha=clamp(Math.min(run.guide-105,420-run.guide)/20,0,1);
  ctx.font='800 18px '+FONT; ctx.textAlign='center'; ctx.textBaseline='middle';
  const text=message[lv.li%CHAPTER_SIZE], w=ctx.measureText(text).width+52, y=192+Math.sin(time*0.055)*3;
  hudPill(377-w/2,y-20,w,40); ctx.fillStyle='#fff';
  ctx.fillText(text,382,y+1);
  ctx.restore();
}
function unlockSpark(ch) {
  if(!ch.unlock || ch.solvedT>38) return;
  const {x,y}=ch.unlock, t=ch.solvedT, [tx,ty]=ch.tiles[0];
  const endX=(tx+0.5)*T, endY=ch.type==='gate' ? GY*T-115 : ty*T-14;
  for(let j=6;j>=0;j--) {
    const u=clamp((t-j)/24,0,1), dx=x+(endX-x)*u, dy=y+(endY-y)*u-90*Math.sin(Math.PI*u);
    const k=clamp((38-t)/10,0,1);
    if(j) twinkle(dx,dy,(13-j)*k,j%2?'#fff':'#ffd432');
    else {
      glow(dx,dy,56,'#fff686',0.9*k);
      if(!prop(8,dx,dy,35*k,35*k)) twinkle(dx,dy,23*k,'#fff3bf');
    }
  }
}
function drawBloom(p) {
  const cx=p.x+15, cy=p.y+29, k=Math.min(1,p.bloom/40);
  glow(cx,cy,62,'#ffea61',0.55*k);
  for(let i=0; i<5;i++) {
    const phase=time*0.05+i*TAU/5;
    const x=cx+Math.cos(phase)*48, y=cy+Math.sin(phase)*18-8;
    ctx.save(); ctx.translate(x,y); ctx.rotate(Math.cos(phase)*0.3);
    const wing=0.28+Math.abs(Math.sin(time*0.44+i))*0.72;
    ctx.scale(wing*k,k);
    for(const side of [-1,1]) {
      ctx.save(); ctx.rotate(side*0.75);
      ell(0,-6,4.8,7.2,RAINBOW[i],'#fff9c6',1.2); ctx.restore();
      ell(side*4,1,3.6,3.6,'#ffeb77');
    }
    ctx.restore();
  }
}
// ====================== drawing: effects, HUD, screens ======================
function drawEventItems() {
  if(FESTS[event.type])return drawFestival(event);
  if(event.type==='pair') return drawLanterns(event);
  for (const it of event.items) {
    if (it.got || it.popped) continue;
    if (it.k === 'c') { drawCarrot(it.x, it.y); continue; }
    const by = it.y + Math.sin(time * 0.05 + it.i) * 6, wob = it.wob > 0 ? Math.sin(it.wob * 0.8) * 4 : 0, x = it.x + wob;
    if (it.i === event.next && event.idle > 200) { const r = 33 + Math.sin(time * 0.2) * 3; ell(it.x, by, r, r, null, '#ffeb3b', 5); }
    ell(x, by, 26, 26, rg(x - 8, by - 9, 2, 30, 'rgba(255,255,255,.95)', 'rgba(190,235,255,.8)', 'rgba(120,200,250,.85)'), '#1e9be0', 2.6);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, by, 20, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    ell(x + 12, by + 13, 2.4, 2.4, 'rgba(255,255,255,.8)');
    ctx.font = `800 23px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; outText(String(it.v), x, by + 2, '#01579b', 'rgba(255,255,255,.85)', 4);
  }
}
function drawRainbow(a) {
  ctx.save(); ctx.globalAlpha = 0.5 * a; ctx.lineWidth = 17;
  RAINBOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(VW / 2, VH + 60, 520 - i * 16, Math.PI, 0); ctx.stroke(); });
  ctx.restore();
}
function drawEventUI() {
  if(FESTS[event.type])return festivalUI(event);
  if(event.type==='pair') return lanternHUD(event);
  const ev = event, s = S(), a = clamp(Math.min(ev.t / 20, (ev.dur - ev.t) / 20), 0, 1);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const bw = 320, bx = VW / 2 - bw / 2, by = 62; // time left
  rr(bx - 4, by - 4, bw + 8, 20, 10); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill(); ctx.strokeStyle = 'rgba(74,52,42,.35)'; ctx.lineWidth = 2; ctx.stroke();
  rr(bx, by, Math.max(12, bw * (1 - ev.t / ev.dur)), 12, 6); ctx.fillStyle = lg(bx, 0, bx + bw, 0, ...RAINBOW); ctx.fill();
  if (ev.type === 'bubbles') { // the counting sequence so far
    const txt = ev.seq.map((v, i) => i < ev.next ? v : '?').join('   ');
    ctx.font = `800 26px ${FONT}`; const w = ctx.measureText(txt).width;
    rr(VW / 2 - w / 2 - 20, 88, w + 40, 44, 16); ctx.fillStyle = 'rgba(255,253,247,.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#29b6f6'; ctx.stroke();
    ctx.fillStyle = '#01579b'; ctx.fillText(txt, VW / 2, 111);
  }
  if(ev.type!=='bubbles'&&ev.t>=130){
    hudPill(444,91,136,37);
    cardText(ev.won?'★  +5':'★  '+ev.hits+' / '+ev.goal,512,110,22,'#ffed98');
  }
  if (ev.t < 130) { // title card
    const k = Math.min(1, ev.t / 10) * (1 + Math.max(0, 1 - ev.t / 10) * 0.3), y = ev.type === 'bubbles' ? 182 : 154;
    ctx.globalAlpha = a * clamp((130 - ev.t) / 20, 0, 1);
    ctx.font = `800 ${Math.round(58 * k)}px ${FONT}`;
    ctx.lineWidth = 12; ctx.strokeStyle = '#ffffff'; ctx.strokeText(s.eventNames[ev.type], VW / 2, y);
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(s.eventNames[ev.type], VW / 2, y);
    ctx.fillStyle = lg(VW / 2 - 200, 0, VW / 2 + 200, 0, ...RAINBOW); ctx.fillText(s.eventNames[ev.type], VW / 2, y);
    ctx.font = `800 24px ${FONT}`; outText(s.eventTips[ev.type], VW / 2, y + 52, INK, '#ffffff', 6);
  }
  ctx.restore();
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
    const xa = X(pts[i]), xb = X(pts[i + 1]), h = Math.min(22, 11 + Math.abs(xb - xa) * 0.1);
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
  const q = ch.q, s = S(), done = ch.solved || ch.wait > 0;
  if(q.voice) return drawVoyagePanel(ch,done);
  const hasHint = ch.showHint && !done;
  const hasLine = hasHint && q.hint.line;
  const compact = settings.lang === 'zh' && q.tokens.length <= 5 && !hasHint;
  const pw = hasHint ? 672 : compact ? 474 : 600, px = (VW-pw)/2, py=67, ph=hasLine ? 208 : hasHint ? 158 : 115;
  const edge = done ? ['#48b94c','#278350'] : ch.type === 'boss' ? ['#9551db','#483186'] : ['#148bba','#17477f'];
  const pop = ch.panelT !== undefined ? Math.min(1, (time - ch.panelT) / 10) : 1, k = 0.9 + 0.1 * pop * (2 - pop);
  ctx.save();
  ctx.translate(VW / 2, py + ph / 2); ctx.scale(k, k); ctx.translate(-VW / 2, -(py + ph / 2)); ctx.globalAlpha = pop;
  rr(px,py+5,pw,ph,24); ctx.fillStyle='rgba(27,26,63,.25)'; ctx.fill();
  rr(px,py,pw,ph,24); ctx.fillStyle=lg(0,py,0,py+ph,...edge); ctx.fill();
  ctx.lineWidth=3; ctx.strokeStyle='#fff'; ctx.stroke();
  rr4(px+4,py+37,pw-8,ph-41,5,5,20,20);
  ctx.fillStyle=lg(0,py+37,0,py+ph,'#fffef8','#ffefd3'); ctx.fill();
  ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.font='800 19px '+FONT; ctx.fillStyle='#fff';
  ctx.fillText((done?'✓  ':'')+q.prompt, px+19, py+20, pw-(done?40:settings.lang==='zh'?230:255));
  if (ch.type === 'boss' || !done) {
    ctx.textAlign='right'; ctx.font='700 15px '+FONT; ctx.fillStyle='#fff3a6';
    const step = Math.min(3, 3-ch.hp+(done?0:1));
    const note = ch.type === 'boss' ? (settings.lang==='zh' ? '猫头鹰教授  ' : 'Professor Hoot  ') + step + ' / 3' : s.bump;
    ctx.fillText(note,px+pw-17,py+20);
  }
  // tokens
  let size = q.big ? 64 : hasLine ? 40 : 46; const gap = 12;
  const toks = q.tokens.map(t => (t.t === 'blank' && done) ? Object.assign({}, q.answers[q.correct], { solvedAns: true }) : t);
  let total = toks.reduce((a, t) => a + tokenWidth(t, size) + gap, -gap);
  if (total > pw - 40) { size *= (pw - 40) / total; total = pw - 40; }
  let cx = VW / 2 - total / 2;
  const cy = py + (hasLine ? 68 : 74);
  for (const t of toks) {
    const w = tokenWidth(t, size);
    if (t.solvedAns) { ell(cx + w / 2, cy, w / 2 + 10, size * 0.55, '#c8e6c9', '#43a047', 3); }
    drawToken(t, cx + w / 2, cy, size, 1e9, t.solvedAns ? '#1b5e20' : '#172b52');
    cx += w + gap;
  }
  if (hasHint) {
    ctx.font = `700 19px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#6a1b9a';
    const label = '💡 ' + q.hint.text;
    const lw = ctx.measureText(label).width;
    const hts = q.hint.tokens || [];
    const htw = hts.length * 36;
    let hx = VW / 2 - (lw + htw + 10) / 2;
    const hy = py + (hasLine ? 106 : 131);
    ctx.fillText(label, hx, hy);
    hx += lw + 24;
    for (const t of hts) { drawToken(t, hx, hy, 34); hx += 36; }
    if (hasLine) drawNumberLine(q.hint.line, px + 60, px + pw - 60, py + 169, time - (ch.hintT || 0));
  }
  ctx.restore();
}

function drawHeart(x, y, r, full) {
  ctx.save(); heartPath(x, y, r);
  ctx.fillStyle = full ? lg(0, y - r, 0, y + r, '#ff9ba6', '#ff3557', '#d81247') : 'rgba(255,255,255,.55)'; ctx.fill(); ctx.strokeStyle = full ? '#ffeced' : 'rgba(120,90,100,.6)'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  if (full) ell(x - r * 0.42, y - r * 0.32, r * 0.24, r * 0.16, 'rgba(255,255,255,.75)');
  ctx.restore();
}
function pill(x, y, w, h) {
  rr(x + 1, y + 3, w - 2, h, h / 2); ctx.fillStyle = 'rgba(40,20,60,.18)'; ctx.fill();
  rr(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill(); ctx.strokeStyle = 'rgba(74,52,42,.25)'; ctx.lineWidth = 2; ctx.stroke();
}
function hudPill(x,y,w,h) {
  rr(x,y+3,w,h,h/2); ctx.fillStyle='rgba(22,27,70,.24)'; ctx.fill();
  rr(x,y,w,h,h/2); ctx.fillStyle=lg(0,y,0,y+h,'#374e80ed','#172e57ed'); ctx.fill();
  ctx.strokeStyle='#fffbea'; ctx.lineWidth=2.4; ctx.stroke();
}
function drawHUD() {
  const listening = !!(levelOf('voice') && activeCh?.q && !activeCh.solved && !(activeCh.wait>0));
  if (hud.classList.contains('listening') !== listening) hud.classList.toggle('listening',listening);
  ctx.save();
  ctx.textAlign='center'; ctx.textBaseline='middle';
  hudPill(15,13,105,39);
  for(let i=0; i<3; i++) drawHeart(38+i*29.5,32,12,i<hearts);
  hudPill(129,13,88,39);
  const pk=1+hudPop*0.025;
  ctx.save(); ctx.translate(152,34); ctx.rotate(0.3); ctx.scale(pk,pk);
  blitCarrot(0,0); ctx.restore();
  ctx.font='900 '+(23*pk)+'px '+FONT; ctx.fillStyle='#fff';
  ctx.fillText(String(run.carrots),186,34,48);
  hudPill(226,13,107,39);
  lv.clovers.forEach((c,i)=> {
    const x=249+i*30;
    ell(x,32,12,12,'#13274a');
    drawClover(x,31,10,c.got?1:c.old?0.78:0.42,true);
  });
  if(lv.practice){ctx.fillStyle='#fff9c5';ctx.fillText(lv.challenges.filter(c=>c.solved).length+' / 3',279,33);}
  const name=lv.practice?S().topicNames[TOPICS.indexOf(lv.practice)]:(lv.li+1)+'  '+S().levelNames[lv.li], dist=lv.goal.x*T;
  const tx=411,w=202,prog=clamp(player.x/dist,0,1);
  ctx.font='900 18px '+FONT;
  outText(name,512,22,'#fff','#183459',4.5);
  rr(tx-3,38,w+6,12,6); ctx.fillStyle='#183459'; ctx.fill();
  ctx.strokeStyle='#fffaf1'; ctx.lineWidth=2; ctx.stroke();
  rr(tx,41,Math.max(6,w*prog),6,3); ctx.fillStyle='#ffd44d'; ctx.fill();
  for(const ch of lv.challenges) {
    const x=tx+w*ch.x0*T/dist;
    ell(x,44,3.4,3.4,ch.solved?'#acfd6d':'#aec1d2','#163459',1);
  }
  if (lv.bell && !lv.bell.rung) twinkle(tx+w*lv.bell.x/dist,44,8,'#ffdc6a');
  ell(tx+prog*w,44,6,6,'#ffac22','#fff',2.5);
  prop(8,tx+w+4,43,24,24);
  if(player.bloom && !listening && !activeCh) {
    hudPill(16,65,176,34);
    flower(34,82,4,0.58);
    ctx.font='800 15px '+FONT; ctx.fillStyle='#fffac3';
    ctx.fillText(S().attract,109,79,138);
    rr(56,90,Math.max(3,118*player.bloom/420),4,2);
    ctx.fillStyle='#9ffd8c'; ctx.fill();
  }
  ctx.restore();
  for (const f of flyers) { const u = f.t / 22, e = u * u * (3 - 2 * u), x = f.x + (152 - f.x) * e, y = f.y + (30 - f.y) * e - Math.sin(u * Math.PI) * 50; ctx.save(); ctx.translate(x, y); ctx.scale(1 - u * 0.35, 1 - u * 0.35); blitCarrot(0, 0); ctx.restore(); }
}
function drawVignette(ti) {
  const strong = ti === 2 ? 0.5 : ti === 4 ? 0.36 : 0.2;
  blit(sprite('vig' + ti, VW, VH, () => { ctx.fillStyle = rg(VW / 2, VH * 0.48, VH * 0.42, VW * 0.72, 'rgba(25,12,60,0)', `rgba(25,12,60,${strong})`); ctx.fillRect(0, 0, VW, VH); }, 1), 0, 0);
}
// circular wipe used when a level starts and ends
function drawIris() {
  if (!iris) return;
  const u = clamp(iris.t / iris.dur, 0, 1), e = iris.out ? 1 - u * u : u * u, r = e * 1100;
  ctx.save(); ctx.fillStyle = '#2b2347'; ctx.beginPath(); ctx.rect(-2, -2, VW + 4, VH + 4); ctx.arc(iris.x, iris.y, Math.max(0, r), 0, TAU, true); ctx.fill('evenodd');
  if (r > 4) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(iris.x, iris.y, r, 0, TAU); ctx.stroke(); }
  ctx.restore();
}

// ---- title screen ----
// The lettering is painted separately so the same artwork works in both languages.
function drawLogo() {
  const zh = settings.lang === 'zh';
  const badge = sprite('logo'+settings.lang,500,260,()=>{
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round';
    const word = (str, size, y, space, lower) => {
      ctx.font=(zh?'700 ':'1000 ')+size+'px '+(zh?FONT:'"Cooper Black","Arial Rounded MT Bold","Trebuchet MS",system-ui');
      const letters=[...str], widths=letters.map(c=>ctx.measureText(c).width+space);
      const len=widths.reduce((a,b)=>a+b);
      const k=Math.min(1,(lower?346:406)/len);
      ctx.save(); ctx.translate(250,y); ctx.scale(k,1);
      function layer(color,width,dy) {
        let x=-len/2;
        letters.forEach((c,i)=>{
          const s=(i-(letters.length-1)/2)/letters.length;
          ctx.save(); ctx.translate(x+widths[i]/2,dy+s*s*48);
          ctx.rotate(0.28*s+0.047*Math.sin(3.6*i+1));
          ctx.strokeStyle=ctx.fillStyle=color;
          ctx.lineWidth=width; ctx.strokeText(c,0,0); ctx.fillText(c,0,0);
          ctx.restore(); x+=widths[i];
        });
      }
      layer('rgba(34,56,105,.3)',31,13);
      layer('#fffdeb',31,7); layer('#fffdeb',31,0);
      layer('#103761',22,8); layer('#103761',22,0);
      layer(lower?'#c5491b':'#088baf',zh?4:10,4);
      layer(lower?'#ffe480':'#99f5ff',zh?1.2:5,0);
      layer(lg(0,-size*0.42,0,size*0.43,...(lower?['#fff563','#ffcc15','#ff8418']:['#fffdf4','#ffffff','#aaeeff'])),zh?0.2:1,0);
      ctx.restore();
    };
    ctx.translate(0,-1); ctx.rotate(-0.033);
    word(zh?'布兔数学':'Number',zh?77:94,75,zh?6:0,false);
    word(zh?'跳跳乐':'Hop',zh?103:123,171,zh?5:1,true);
  });
  const fall=2.5*Math.sin(time*0.043);
  blit(badge,18,44+fall);
  for(const [x,y,s] of [[69,204,45],[450,189,46],[461,94,21]]) {
    ctx.save(); ctx.translate(x,y+fall); ctx.rotate(0.22*Math.sin(time*0.035+x));
    prop(8,0,0,s,s); ctx.restore();
    twinkle(x-5,y-12+fall,6+4*Math.cos(time*0.063+x),'#fff');
  }
}
function drawTitleScene() {
  if(ready('festival')) {
    ctx.drawImage(art.festival,0,0,VW,VH);
    for(let i=0;i<19;i++) {
      const a=0.72+i*0.263, x=740+Math.cos(a)*252, y=186+Math.sin(a)*154;
      twinkle(x,y,4+3*Math.cos(i*32), '#fff9bd', Math.max(0,Math.sin(i*1.4+time*0.047)));
    }
    windPetals(time*0.45,false);
  } else drawBackground(0,0);
  if(menuView==='title') drawLogo();
}

// ---- world map (level select) ----
const MAP_NODES = [[126, 303], [321, 186], [515, 305], [708, 185], [898, 285]];
function mapIsland(i, locked) {
  return sprite('map' + i + +locked, 190, 190, () => {
    const P = THEMES[i], cx = 95, y = 110, rock = P.style === 'cloud' ? '#cfd6fb' : darken(P.soil, 0.05), top = P.style === 'rock' ? '#6a5ab0' : P.style === 'brick' ? '#8f86b0' : P.grass;
    ctx.fillStyle = lg(0, y, 0, y + 70, rock, darken(rock, 0.35));
    ctx.beginPath(); ctx.moveTo(cx - 76, y); ctx.quadraticCurveTo(cx - 52, y + 44, cx - 14, y + 70); ctx.quadraticCurveTo(cx + 8, y + 50, cx + 30, y + 56); ctx.quadraticCurveTo(cx + 62, y + 30, cx + 76, y); ctx.closePath(); ctx.fill();
    ell(cx, y, 78, 17, darken(top, 0.18)); ell(cx, y - 4, 78, 16, top); ell(cx - 14, y - 8, 48, 7, lighten(top, 0.3));
    if (i === 0) { pTree(cx - 44, y - 6, 0.6, '#4cae41', '#8f5d38'); pTree(cx + 50, y - 4, 0.45, '#5cbd4a', '#8f5d38'); pFlower(cx + 26, y + 2, 1.3, '#ff9ec4'); pFlower(cx - 20, y + 6, 1.2, '#ffffff'); }
    if (i === 1) { pShroom(cx - 44, y - 4, 0.7, '#ff6f61', '#fff3da', '#fff1dc'); pShroom(cx + 48, y - 2, 0.5, '#ffb24d', '#fff3da', '#fff1dc'); pFern(cx + 22, y + 2, 0.6, '#2f9c68'); }
    if (i === 2) { pCrystal(cx - 46, y - 2, 0.85, '#6ff2ff'); pCrystal(cx + 48, y, 0.65, '#ff8ad8'); }
    if (i === 3) { pCloud(cx - 50, y - 12, 0.42, '#ffffff', '#e6e3ff'); pCloud(cx + 54, y - 6, 0.36, '#ffffff', '#e6e3ff'); ctx.save(); ctx.globalAlpha = 0.8; ctx.lineWidth = 4; RAINBOW.forEach((c, k) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, y - 2, 62 - k * 4, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); }); ctx.restore(); }
    if (i === 4) { pTower(cx - 46, y - 2, 22, 50, '#4b3d8f', '#ffd66b', '#3a2f78'); pPine(cx + 48, y, 0.5, '#3a2f78'); ell(cx + 58, y - 70, 10, 10, '#fff7dc'); }
    if (locked) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(150,152,180,.72)'; ctx.fillRect(0, 0, 190, 190); }
  });
}
function drawMapScene() {
  const bg=mapChapter?'lantern':'clouds',base=CHAPTER_SIZE*mapChapter;
  if (ready(bg)) {
    ctx.drawImage(art[bg],0,0,VW,VH);
    ctx.fillStyle=mapChapter?'rgba(25,20,79,.51)':'rgba(41,42,117,.18)'; ctx.fillRect(0,0,VW,VH);
    motes(time*0.4,23,'#fffcce',0.9,'twinkle');
  } else blit(sprite('bgmapsky', VW, VH, () => {
    ctx.fillStyle = lg(0, 0, 0, VH, [0, '#4aa8f5'], [0.55, '#a5dcff'], [1, '#fff1d8']); ctx.fillRect(0, 0, VW, VH);
    glow(120, 90, 260, '#fff7c2', 0.8);
    const r = rng(5); for (let x = -20; x < VW + 60; x += 52) ell(x, 560 + r() * 14, 60, 40 + r() * 16, 'rgba(255,255,255,.75)');
  }, bgScale()), 0, 0);
  if (bgTheme !== -2) { dropSprites('bgl'); bgTheme = -2; }
  if (!ready(bg)) drawClouds(time * 0.5, 7, '#ffffff', '#d9efff', 20, 470);
  const s = S(), unlocked = chapterLimit(mapChapter);
  const Y = i => MAP_NODES[i][1] + Math.sin(time * 0.03 + i * 1.3) * 4;
  // dotted path between islands
  for (let i = 0; i < MAP_NODES.length - 1; i++) {
    const [x0] = MAP_NODES[i], [x1] = MAP_NODES[i + 1], y0 = Y(i), y1 = Y(i + 1), on = i + 1 < unlocked;
    for (let k = 1; k < 9; k++) { const u = k / 9, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 34 - 26; ell(x, y, on ? 6 : 5, on ? 6 : 5, on ? '#ffd54f' : 'rgba(255,255,255,.75)', on ? '#b8860b' : 'rgba(120,140,180,.5)', 1.6); }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  MAP_NODES.forEach(([x], i) => {
    const y = Y(i), lock = i >= unlocked, P = THEMES[i];
    if(!lock) glow(x,y,141,'#fff4ac',0.95);
    if (mapChapter && ready('archipelago')) {
      ctx.drawImage(art.archipelago,i%3*512,Math.floor(i/3)*512,512,512,x-102,y-108,204,204);
    } else if (!island(i,x,y-6,206)) {
      const isl = mapIsland(i, lock); ctx.drawImage(isl.c,x-95,y-98,isl.w,isl.h);
    }
    // node button
    const k = !lock && i === unlocked - 1 ? 1 + Math.sin(time * 0.1) * 0.05 : 1;
    ctx.save(); ctx.translate(x-62, y+33); ctx.scale(k*0.78,k*0.78);
    if (!lock) glow(0, 0, 56, '#ffffff', 0.55);
    ell(0, 4, 31, 31, 'rgba(40,20,60,.25)'); ell(0, 0, 31, 31, lock ? lg(0, -30, 0, 30, '#cfd2e4', '#a2a6c0') : lg(0, -30, 0, 30, lighten(P.ui, 0.35), P.ui), '#ffffff', 5); ell(0, 0, 33.5, 33.5, null, 'rgba(74,52,42,.45)', 2);
    ell(-9, -14, 11, 6, 'rgba(255,255,255,.35)');
    if (lock) { rr(-10, -3, 20, 16, 4); ctx.fillStyle = '#6f7391'; ctx.fill(); ctx.strokeStyle = '#6f7391'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -4, 7, Math.PI, 0); ctx.stroke(); }
    else { ctx.font = `800 34px ${FONT}`; outText(String(base+i+1), 0, 2, '#ffffff', 'rgba(60,30,60,.55)', 5); }
    ctx.restore();
    if(progress.seals&(1<<(base+i))){
      ctx.save();ctx.translate(x+60,y+53);ctx.rotate(.18);
      ell(0,0,20,20,'#ffbd27','#fff8de',3);ell(0,0,15,15,null,'#b9620c',2);
      starPath(0,0,12);ctx.fillStyle='#fffce4';ctx.fill();ctx.restore();
    }
    // name, stars, clovers
    ctx.font = `800 17px ${FONT}`; const name = s.levelNames[base+i], w = ctx.measureText(name).width + 28;
    pill(x - w / 2, y + 84, w, 28); ctx.fillStyle = lock ? '#8d8fa8' : '#5d4037'; ctx.fillText(name, x, y + 99);
    const topic=s.levelTags[base+i];
    ctx.font='800 15px '+FONT;
    outText(topic,x,y+127,'#fff7cf','#253664',4);
    if (!lock) {
      const st = progress.stars[base+i] || 0;
      for (let k2 = 0; k2 < 3; k2++) { starPath(x - 24 + k2 * 24, y + 151 - (k2 === 1 ? 3 : 0), 10); ctx.fillStyle = k2 < st ? '#ffc928' : 'rgba(255,255,255,.7)'; ctx.fill(); ctx.strokeStyle = k2 < st ? '#a86a00' : 'rgba(120,120,150,.6)'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke(); }
      for (let k2 = 0; k2 < 3; k2++) drawClover(x - 20 + k2 * 20, y + 171, 6.5, k2 < cloverCount(base+i) ? 1 : 0.25, true);
    }
  });
  const cur = Math.min(unlocked, CHAPTER_SIZE) - 1, ph = (time * 0.05) % Math.PI, hop = Math.sin(ph) * 16;
  drawBunny(MAP_NODES[cur][0] + 58, Y(cur) - 14 - hop, -1, { air: hop > 3, vy: -Math.cos(ph) * 6, scale: 0.8, mood: 'happy' });
}

// ---- main render ----
function render() {
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  if (!lv || state === 'menu') { if (menuView === 'map') drawMapScene(); else drawTitleScene(); drawIris(); return; }
  const ti = lv.theme, P = THEMES[ti], p = player;
  drawBackground(ti, cam.x);
  drawWeather();
  if (event && event.type!=='pair' && !FESTS[event.type]) drawRainbow(clamp(Math.min(event.t / 30, (event.dur - event.t) / 30), 0, 1));
  const near = x => x > cam.x - 3 * T && x < cam.x + VW + 3 * T;
  ctx.save(); ctx.translate(-Math.round(cam.x) + (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  const c0 = Math.max(0, Math.floor(cam.x / T) - 1), c1 = Math.min(lv.W - 1, Math.ceil((cam.x + VW) / T) + 1);
  if (lv.goal && (lv.goal.x + 5) >= c0 && (lv.goal.x - 5) <= c1) drawGoal();
  for (const cp of lv.checkpoints) if (cp.x >= c0 && cp.x <= c1 && cp !== lv.checkpoints[0]) drawCheckpoint(cp);
  const painted = ready('terrain');
  if (painted) paintTerrain(ti);
  else for (let ty = 0; ty < ROWS; ty++) for (let tx = c0; tx <= c1; tx++) { const c = lv.grid[ty][tx]; if (c === '#') drawGround(tx, ty, P, ti); }
  for (const d of (lv.decor || (lv.decor = makeDecor()))) if (d.tx >= c0 && d.tx <= c1 && lv.grid[Math.round(d.y / T)][d.tx] === '#') drawDecor(d, P);
  for (let ty = 0; ty < ROWS; ty++) for (let tx = c0; tx <= c1; tx++) { const c = lv.grid[ty][tx]; if (c !== '.' && c !== '#' && !(painted && c === '=')) drawTile(c, tx, ty, P, ti); }
  for (const m of lv.movers) if (near(m.x)) drawMover(m);
  drawTrails();
  for (const c of lv.carrots) if (!c.got && c.x > cam.x - T && c.x < cam.x + VW + T) drawCarrot(c.x, c.y);
  for (const m of lv.shrooms) if (near(m.x)) drawShroom(m);
  for (const f of lv.fluffs) if (near(f.x)) drawFluff(f);
  if (lv.bell && near(lv.bell.x)) drawBell(lv.bell);
  for (const c of lv.clovers) if (!c.got && !c.inCrate && near(c.x)) drawClover(c.x, c.y, 15, c.old ? 0.45 : 1);
  if (event) drawEventItems();
  if (lv.owl && near(lv.owl.x)) drawOwl(lv.owl);
  for (const en of lv.enemies) if (en.x > cam.x - 2 * T && en.x < cam.x + VW + T && (!en.dead || en.deadT < 40)) drawEnemy(en);
  for (const sh of lv.shots) { glow(sh.x, sh.y, 34, '#fff27a', 0.9); starPath(sh.x, sh.y, 13, 5, 0.47, time * 0.3); ctx.fillStyle = '#ffd54f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke(); }
  if (!(cine && cine.hide)) {
    const cx = p.x + p.w / 2, sc = cine && cine.scale !== undefined ? cine.scale : 1;
    drawShadow(cx, p.y + p.h, 21 * sc);
    if(p.bloom) drawBloom(p);
    if (!(p.inv > 0 && time % 8 < 4 && !p.star))
      drawBunny(cx, p.y + p.h, p.facing, { frame:actorFrame(p), squash:p.squash, stride: cine ? undefined : p.stride, skid: p.skid, run: p.onGround ? Math.min(1, Math.abs(p.vx) / 3) : 0, air: !p.onGround, vy: p.vy, glide: p.gliding, star: p.star > 0 && (p.star > 90 || time % 10 < 6), mood: p.inv > 50 && !p.star ? 'hurt' : p.happy > 0 ? 'happy' : '', scale: sc });
  }
  if(activeCh?.unlock) unlockSpark(activeCh);
  for (const pt of particles) drawParticle(pt);
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    const k = Math.min(1, (80 - f.life) / 8); ctx.globalAlpha = Math.min(1, f.life / 25);
    ctx.font = `800 ${Math.round((f.size || 24) * (0.6 + 0.4 * k))}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const margin=Math.min(VW/2,ctx.measureText(f.text).width/2 + 10);
    const fx=clamp(f.x,cam.x+margin,cam.x+VW-margin);
    outText(f.text, fx, f.y, f.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  gardenEdges(ti);
  drawVignette(ti);
  if (!cine) { drawHUD(); drawGardenGuide(); if (event) drawEventUI(); drawPanel(); }
  drawIris();
}
// Scene cards share a paper frame, with live teaching aids inside it.
function paper(x,y,w,h,r,fill,edge,lw=2) {
  rr(x,y,w,h,r); ctx.fillStyle=fill; ctx.fill();
  if(edge){ctx.strokeStyle=edge; ctx.lineWidth=lw; ctx.stroke();}
}
function cardText(value,x,y,size,color='#263b68',width=500){
  ctx.font='900 '+size+'px '+FONT;
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=color;
  ctx.fillText(String(value),x,y,width);
}
function drawVoyagePanel(ch,done){
  const q=ch.q,m=q.model,zh=settings.lang==='zh',hint=ch.showHint&&!done;
  const age=time-(ch.panelT??time),pop=clamp(age/10,0,1);
  const stage=hint?clamp((time-ch.hintT)/90,0,1):0;
  const handsOn=!done && (q.voice==='share'||q.voice==='later');
  const h=hint||handsOn?207:177,cy=171;
  const edge=done?'#198356':ch.type==='boss'?'#642e91':'#185184';
  ctx.save(); ctx.globalAlpha=pop; ctx.translate(0,-12*(1-pop)**2);
  paper(226,74,572,h,24,'#171a413f');
  paper(226,66,572,h,24,lg(0,66,0,66+h,'#fff','#fffbec'),edge,3.5);
  paper(230,70,564,39,19,lg(0,70,0,109,done?'#4bbe67':ch.type==='boss'?'#a16ddd':'#239cca',edge));
  cardText(q.prompt,done||!hint?476:512,90,22,'#fff',done||!hint?413:528);
  if(!hint){
    paper(706,73,84,32,16,done?'#e1ffd4':'#ffe278');
    cardText(done?'✓ '+q.answerLabel:zh?'提示 ?':'Hint ?',748,90,18,done?'#13734c':'#7d450b',72);
  } else {
    paper(238,236,548,30,15,'#eee8ff');
    cardText(q.hint.text,512,252,18,'#633b97',525);
  }
  if(handsOn && !hint){
    const distribute=ch.rounds===m.each?(zh?'↻ 再分一次':'↻ Start over'):(zh?'点一下盘子，给每人分一块':'Tap a plate to give everyone one cookie');
    const advance=zh?'点一下钟面，看指针怎么走':'Tap the clock to move the hands';
    paper(301,234,422,32,16,'#d8f2ff','#8dcfea',1.5);
    cardText(q.voice==='share'?distribute:advance,512,251,18,'#19588b',405);
  }
  if(q.festival){
    drawLesson(ch,done,hint,stage);ctx.restore();return;
  }
  if(q.kind==='compare'){
    const left=hint&&m.b?m.expr+' = '+(m.a+m.b):m.expr;
    paper(252,133,206,76,21,'#dff4fe','#addaf6');
    paper(566,133,206,76,21,'#ffead7','#fed0ad');
    cardText(left,355,cy+3,41,'#134e87',186);
    drawToken(done?q.answers[q.correct]:BL(),512,cy,55);
    cardText(m.right,669,cy+3,42,'#b34e17');
  }
  if(q.kind==='place'){
    const blocks=q.voice==='blocks';
    const start=blocks?512-(m.tens*23+(m.ones?100:0))/2+10:338;
    for(let i=0;i<m.tens;i++){
      const x=start+i*23;
      paper(x-9,cy-51,18,102,4,'#1588bb','#11538a');
      for(let j=0;j<10;j++) paper(x-8,cy-50+j*10,16,9,2,lg(0,cy-50+j*10,0,cy-41+j*10,'#b9faff','#4bbbea'));
    }
    for(let i=0;i<m.ones;i++){
      const x=start+m.tens*23+18+i%3*24,y=cy+30-Math.floor(i/3)*24;
      paper(x-9,y-10,18,19,4,'#eb8421','#bc5b17');
      paper(x-8,y-10,16,15,4,lg(0,y-10,0,y+5,'#fff8a6','#ffbd2f'));
    }
    if(!blocks) [m.tens,m.ones].forEach((v,i)=>{
      const x=668+i*66,target=(i===0)===(q.voice==='tens');
      paper(x-29,cy-43,58,86,15,target&&hint?'#fff0a2':'#edf1fa',target&&hint?'#ffb115':'#d7e1ec',3);
      cardText(v,x,cy-(hint?7:0),48,i?'#c86317':'#186fb0');
      if(hint) cardText(zh?['十位','个位'][i]:['Tens','Ones'][i],x,cy+29,15);
    });
  }
  if(q.kind==='clock'){
    const later=q.voice==='later';
    if(later&&(hint||done)){
      drawDial(362,cy+3,m.t);
      drawDial(662,cy+3,m.t+30*(done?1:stage));
      cardText(zh?'+30 分钟':'+30 min',512,cy-13,24,'#a34228');
      cardText('⟶',512,cy+12,36,'#a34228');
    } else if(later){
      drawDial(438,cy+3,m.t);
      cardText(zh?'再过':'In',607,cy-20,19,'#62769a');
      cardText(zh?'30 分钟':'30 min',607,cy+14,31,'#a34228');
    } else {
      drawDial(438,cy+3,m.t);
      for(let i=0;i<2;i++){
        const y=cy-16+i*36,col=i?'#db3d32':'#154788';
        paper(544,y-4,i?49:32,8,4,col);
        cardText(zh?['时针','分针'][i]:['Hours','Minutes'][i],653,y+1,21,col);
      }
    }
  }
  if(q.kind==='share'){
    const share=q.voice==='share',width=120;
    if(share){
      const dealt=(ch.rounds||0)*m.count;
      const given=done?m.total:hint?dealt+Math.floor(stage*(m.total-dealt)):dealt;
      for(let i=given;i<m.total;i++) biscuit(512+(i-(m.total-1)/2)*22,131,10);
      for(let i=0;i<m.count;i++){
        const x=512+(i-(m.count-1)/2)*width;
        drawPlate(x,187-(ch.served?Math.max(0,6-(time-ch.served)*.5):0),Math.floor((given+m.count-1-i)/m.count));
      }
    }else for(let i=0;i<m.count;i++) drawPlate(512+(i-(m.count-1)/2)*width,cy,m.each);
  }
  if(q.kind==='shop'){
    if(m.coins){
      m.coins.forEach((v,i)=>{
        const x=512+(i-(m.coins.length-1)/2)*112;
        coinAt(x,cy,v,33+v*.5);
        if(hint&&i) cardText('+',x-56,cy,27,'#c76b19');
      });
    }else{
      paper(268,123,224,98,19,'#fff0d8','#ffdf96'); paper(530,123,224,98,19,'#def5ff','#c2e6f5');
      coinAt(329,cy,m.paid,36); lanternAt(591,cy,.78,'',true);
      cardText(zh?'付出':'Paid',425,cy-21,17,'#8d5724');
      cardText(zh?'标价':'Price',686,cy-21,17,'#31557a');
      cardText(m.paid,425,cy+14,34);cardText(m.price,686,cy+14,34);
      if(hint) cardText('−',511,cy,32);
    }
  }
  ctx.restore();
}
function drawDial(x,y,t){
  ctx.save();ctx.translate(x,y);
  ell(0,0,59,59,'#ffb733','#874415',2.7);ell(0,0,54,54,'#fffef4','#ffe698',3.6);
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30,s=Math.sin(a),c=-Math.cos(a);
    const r=i%5?1:2;
    ell(50*s,50*c,r,r,'#385279');
    if(!(i%5)) cardText(i/5||12,40.5*s,40.5*c+1,14);
  }
  const hand=(a,len,w,color)=>{
    ctx.lineCap='round';ctx.lineWidth=w;ctx.strokeStyle=color;ctx.beginPath();
    ctx.moveTo(0,0);ctx.lineTo(len*Math.sin(a),-len*Math.cos(a));ctx.stroke();
  };
  hand(t*Math.PI/360,25,7,'#154788'); hand(t*Math.PI/30,45,4,'#db3d32');
  ell(0,0,5,5,'#ffc444','#773f20',1.5);
  ctx.restore();
}
function biscuit(x,y,r){
  ell(x,y+1,r,r,'#b45d2b','#913815',1.5);
  ell(x,y-1,r-.6,r-1,rg(x-3,y-4,1,r+2,'#fff6b0','#f4a840'));
  for(const [a,b] of [[-4,-3],[3,4],[5,-4],[-5,4]]) ell(x+a*r/12,y+b*r/12,1.85,1.8,'#8e4023');
}
function drawPlate(x,y,n){
  ell(x,y+3,52,37,'#74b8d2','#3584a3',2);
  ell(x,y,52,37,'#f9ffff','#aedfef',2);
  ell(x,y,44,30,'#d9f2f7','#a5d8e7',2);
  if(!n)cardText('?',x,y+1,27,'#6087a6');
  const slots=n===5?[[-27,-10],[0,-15],[27,-10],[-14,13],[14,13]]:
    n===4?[[-15,-13],[15,-13],[-15,13],[15,13]]:Array.from({length:n},(_,i)=>[(i-(n-1)/2)*27,0]);
  for(const [dx,dy] of slots)biscuit(x+dx,y+dy,12);
}
function coinAt(x,y,v,r){
  ell(x,y+3,r,r,'#d57710','#92481e',2);
  ell(x,y,r,r,lg(x-r,y-r,x+r,y+r,'#ffb433','#fff6ac','#ffb016'),'#e89218',2.6);
  ell(x,y,r-6,r-6,'#ffcc48','#e69523',2);ell(x,y,r-9,r-9,null,'#fff2a2',2);
  cardText(v,x,y+2,v<100?30:23,'#823f0b',r*1.35);
  twinkle(x+r*.77,y-r*.68,8,'#fffbe1');
}
function lanternAt(x,y,k,value,lit) {
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  if(lit) glow(0,0,74,'#ffcd33',.8);
  paper(-5,30,10,24,4,'#ef5828','#a13d1b');
  paper(-16,31,32,9,4,'#ffcd4d','#993f22');
  ell(0,0,41,36,rg(-7,-10,4,48,'#fff9b9','#ff8d29','#d72139'),'#8b242c',3);
  ell(0,0,28,35,null,'#ffcf72',2);
  paper(-15,-40,30,8,4,'#ffce62','#9d4027');
  if(value!==''){
    ell(0,0,25,24,lit?'#fffed2':'#fff2ca','#d66118',2);
    cardText(value,0,2,32,'#902935');
  }else twinkle(0,0,18,'#fff4af');
  ctx.restore();
}
function drawLanterns(ev){
  for(const it of ev.items){
    const x=it.x+Math.sin(it.wob*.9)*it.wob*.28,y=lanternY(it);
    ctx.save();ctx.globalAlpha=ev.chosen&&it!==ev.chosen ? .55 : 1;
    paper(x-2,y-64,4,25,2,'#8f4322');ell(x,y-66,7,6,'#ffce52','#813c1c',2);
    lanternAt(x,y,ev.chosen===it?1.14:1,it.v,ev.chosen===it);ctx.restore();
  }
}
function lanternHUD(ev){
  const zh=settings.lang==='zh',done=ev.round===3;
  ctx.save();
  paper(300,70,424,123,28,lg(0,70,0,195,'#462058','#282253'),'#ffe3a6',4);
  for(let i=0;i<3;i++){ctx.globalAlpha=i<ev.round?1:.38;lanternAt(354+i*37,106,.33,'',i<ev.round);ctx.globalAlpha=1;};
  cardText(done?(zh?'全亮啦！':'All lit!'):S().eventNames.pair,564,106,23,'#ffebac',236);
  const seed=ev.seeds[ev.round-(ev.chosen?1:0)];
  cardText(seed+' + '+(ev.chosen?ev.chosen.v:'?')+' = 10',512,158,39,'#fff');
  const caption=done?'+5 🥕':S().eventTips.pair;
  ctx.font='900 20px '+FONT;outText(caption,512,218,'#fff','#282253',5);
  ctx.restore();
}
// Draw the objects from the same model that grades the answer.
function berry(x,y,k=1,apple=false){
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  if(apple){
    ell(0,2,15,14,rg(-5,-5,1,21,'#ff9574','#f02c35','#b3123c'),'#9e2e26',1.6);
    paper(-1,-19,3,10,1,'#8f5234');ell(6,-15,7,3.7,'#86ce2c','#2c8838',1.5);
    ell(-6,-5,3,2.2,'#fff2c4');ctx.restore();return;
  }
  ctx.beginPath();ctx.moveTo(0,-12);ctx.bezierCurveTo(23,-20,17,10,0,16);
  ctx.bezierCurveTo(-17,10,-23,-20,0,-12);ctx.closePath();
  ctx.fillStyle=rg(-5,-7,2,23,'#ff9681','#ee2238','#b41235');ctx.fill();
  ctx.strokeStyle='#922133';ctx.lineWidth=1.7;ctx.stroke();
  for(const [a,b] of [[-8,-2],[8,-2],[-4,4],[4,4],[0,10]]) ell(a,b,1.1,1.7,'#fff598');
  ell(-6,-6,3.6,2.3,'#ffded4');
  for(let i=-1;i<=1;i++){ctx.save();ctx.rotate(i*1.1);ell(1,-13,3.6,7,'#80cf35','#388331',1.3);ctx.restore();}
  ctx.restore();
}
function tinyCap(x,y){
  paper(x-9,y-3,18,21,7,'#fff3be','#975332');
  ell(x,y-5,17,12,'#ec5637','#9a3734',2);
  ell(x-6,y-8,5,4,'#fffaf2');ell(x+8,y-4,3,3,'#fffaf2');
  for(const s of [-4,4])ell(x+s,y+9,1.5,2,'#513455');
}
function drawLesson(ch,done,hint,stage){
  const {model:m,voice:v,answerLabel}=ch.q,zh=settings.lang==='zh';
  const f=done?1:stage,mid=171;
  const num=(n,x,y=173)=>cardText(n,x,y,32);
  const tray=(x,n)=>{
    paper(x-89,146,178,71,20,lg(0,146,0,217,'#ffc771','#e59636'),'#995322');
    for(let j=0;j<3;j++)paper(x-84,157+j*18,168,5,2,'#c47332');
    for(let i=0;i<n;i++)berry(x+42*(i%3-(Math.min(3,n-i+i%3)-1)/2),156+36*Math.floor(i/3),1.03);
    if(hint)cardText(n,x,128,23);
  };
  const chip=(x,y,n,c)=>{paper(x-27,y-26,54,52,15,c,'#5297c3');num(n,x,y+2);};
  switch(v){
    case 'join': tray(371,m.a);tray(653,m.b);num('+',512);break;
    case 'hops': {
      const step=435/m.b;
      paper(280,134,3,40,1,'#733623');paper(283,134,22,13,3,'#f46255');
      for(let i=0;i<=m.b;i++){
        const x=294+i*step;
        if(i<m.b){
          ctx.lineWidth=3;ctx.strokeStyle='#20a397';ctx.beginPath();ctx.moveTo(x,175);ctx.quadraticCurveTo(x+step/2,102,x+step,175);ctx.stroke();
          ctx.beginPath();ctx.moveTo(x+step-11,171);ctx.lineTo(x+step,175);ctx.lineTo(x+step-1,163);ctx.stroke();
        }
        ell(x,178,6,6,'#fbbd27','#99622c',1.7);
        cardText(i===0||done||i<m.b&&f>=i/m.b?m.a+i:i===m.b?'?':'·',x,209,25);
      }
      const p=(hint||done?f:(time%174)/173)*m.b;
      drawBunny(294+step*p,175-28*Math.abs(Math.sin(p*Math.PI)),1,{hero:0,scale:.41,air:true});
      break;
    }
    case 'hidden': case 'leave': {
      const hide=v==='hidden',n=hide?m.b:m.a;
      if(hide){
        cardText((zh?'一共 ':'Total  ')+m.a,408,131,20);
        paper(576,126,157,93,28,'#cdf0cc','#68af55');
        for(let i=0;i<4;i++){ctx.save();ctx.translate(640+i*9,194);ctx.rotate((i-1.5)*.69);ell(0,-25,18,40,'#6dc759','#34885e',2);ctx.restore();}
        cardText('?',654,174,42,'#fff');
      }
      for(let i=0;i<n;i++){
        const x=(hide?406:512)+(i%5-(Math.min(5,n-i+i%5)-1)/2)*(hide?49:70),y=hide?164+40*Math.floor(i/5):n>5?149+48*Math.floor(i/5):mid;
        if(hide)tinyCap(x,y);
        else {
          const gone=i>=n-m.b;
          ctx.save();if(gone)ctx.globalAlpha=.37;berry(x,y,1.13,true);ctx.restore();
          if(gone)cardText('×',x,y-1,42,'#9c3046');
        }
      }
      if(hint&&hide)cardText(m.a+' − '+m.b,653,211,18);
      break;
    }
    case 'stairs': {
      for(let j=0;j<4;j++){
        const count=m.start+m.step*j,x=340+j*115;
        const n=j===3?done?count:hint?Math.floor(count*f):0:count;
        if(!n)num('?',x);
        for(let i=0;i<n;i++)paper(x-27,209-8*i,54,8,3,lg(x-27,0,x+27,0,'#55b4f3','#c1fcfa','#5891f5'),'#275dab',1.3);
        if(j<3||done)cardText(count,x,226,16);
        if(hint&&j<3)cardText('+'+m.step,x+55,180,18,'#b5451c');
      }
      break;
    }
    case 'repeat': {
      const numbers=m.seq.concat([done?answerLabel:'?']);
      numbers.forEach((n,i)=>{const x=512+(i-(numbers.length-1)/2)*60;
        chip(x,mid,n,hint?['#ffe998','#bef4fa','#ffdbef'][i%m.unit.length]:'#e3f8ff');
        if(hint&&i%m.unit.length===0)paper(x-24,208,60*Math.min(m.unit.length,numbers.length-i)-11,5,2,'#6946b5');
      });
      break;
    }
    case 'corners': {
      const n=m.count;ctx.beginPath();poly(512,171,51,n,-Math.PI/2);
      ctx.fillStyle=lg(0,121,0,220,'#84dcff','#62a3fc');ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#275baa';ctx.stroke();
      for(let i=0;i<n;i++){
        const x=512+Math.sin(TAU*i/n)*51,y=171-Math.cos(TAU*i/n)*51;
        ell(x,y,5,5,'#fff','#275baa',2);
        if(f*n>i){ell(x,y,11,11,'#ffdf45','#b67015');cardText(i+1,x,y+1,15);}
      }
      break;
    }
    case 'shadow':
      ell(512,171,73,56,'#d8edf6');
      ctx.save();ctx.translate(512,171);ctx.rotate(m.angle*(1-f));drawShape(m.s,0,0,45,done?'#ee6369':'#35496c');ctx.restore();break;
    case 'largest': case 'smallest':
      m.nums.forEach((n,i)=>{
        const x=372+i*140,y=170+Math.sin(time*.045+i)*3;
        ell(x,y,49,45,lg(0,y-45,0,y+45,'#edfaff',['#96e2ff','#fbc5d5','#ffe384'][i]),'#4b6b95');
        if(hint){cardText(n>=10?Math.floor(n/10):'',x-12,y,34,'#174e96');cardText(n%10,x+(n>=10?12:0),y,34,'#ad371f');}
        else num(n,x,y);
      });break;
    case 'compose': case 'tenMore': {
      if(v==='compose'){
        for(let i=0;i<2;i++){
          const x=390+i*244;
          paper(x-92,131,184,81,20,i?'#ffe3ad':'#c7f1ff',i?'#e89b32':'#56a6cc');
          cardText([m.tens,m.ones][i],x,158,36);
          cardText((zh?['个十','个一']:['Tens','Ones'])[i],x,194,19);
        }
        num('+',512);
      }else{
        chip(366,mid,m.a,'#cef3ff');num('+',438);
        for(let i=0;i<10;i++){
          const x=477+10*i;paper(x,130+Math.abs(5-i)*2,9,78,3,i%2?'#80cd55':'#ace553','#438740',1.4);
        }
        paper(472,165,109,13,5,'#ef7743','#984022');
        if(hint)cardText('10',527,223,18);
        num('=',614);num(done?answerLabel:'?',686);
      }break;
    }
    case 'earlier': case 'elapsed': {
      const back=v==='earlier';
      drawDial(352,173,m.t);
      if(back&&!hint&&!done)cardText('?',672,174,50);
      else drawDial(672,173,m.t+m.delta*(back?f:1));
      cardText((back?'−30':done?m.delta:'?')+(zh?' 分钟':' min'),512,157,23,'#a94d22');
      cardText('→',512,188,29);
      if(!back&&hint){
        const n=Math.floor(m.delta/5*f);
        for(let j=1;j<=n;j++){const a=(m.t+5*j)*TAU/60;ell(672+50*Math.sin(a),173-50*Math.cos(a),4,4,'#ffd12c','#ae4f10',1);}
        cardText(n+' × 5',512,215,17);
      }
      break;
    }
    case 'plates': {
      const groups=m.total/m.each;
      if(hint||done){
        for(let i=0;i<groups;i++)drawPlate(512+(i-(groups-1)/2)*120,mid,clamp(Math.ceil(f*m.total)-m.each*i,0,m.each));
      } else {
        for(let i=0;i<m.total;i++)biscuit(512+(i%10-(Math.min(10,m.total-i+i%10)-1)/2)*39,m.total>10?150+45*Math.floor(i/10):mid,16);
      }break;
    }
    case 'refill': {
      for(let j=0;j<2;j++){
        const x=384+j*256;paper(x-115,132,230,82,35,'#d5f3ff','#3b95b3',3);
        for(let i=0;i<m.a;i++){
          const cx=x+(i-(m.a-1)/2)*40;
          if(!j||i<m.b||done)biscuit(cx,173,17);
          else if(hint)ell(cx,173,17,17,'#fff7d6','#d48641',2);
        }
      }num('=',512);break;
    }
    case 'checkout': case 'short': {
      const buy=v==='checkout';
      paper(272,122,196,100,18,'#e0f4ff');paper(556,122,196,100,18,'#ffeac9');
      if(buy)berry(325,175,1.85);else coinAt(325,171,m.a,34);
      lanternAt(610,171,.77,'',true);
      cardText(buy?(zh?'草莓':'Berry'):(zh?'已有':'Have'),414,150,16);
      cardText(zh?'灯笼':'Price',701,150,16);
      num(m.a,414,187);num(m.b,701,187);
      if(buy)num('+',512);else if(hint)cardText('+ ? →',512,171,23);
      break;
    }
  }
}
// The chooser keeps its draft separate from both the current run and saved settings.
const DIAL_COLORS=['#385bbf','#178155','#0577b3','#7944bd','#ba4a18'];
function difficultyMark(n){
  if(n===0)return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M10 2 13 10 21 13 13 16 10 24 7 16 0 13 7 10zM19 0l1.4 3.5L24 5l-3.6 1.4L19 10l-1.4-3.6L14 5l3.6-1.5z"/></svg>';
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">'+
    [1,2,3,4].map(i=>`<rect x="${i*6-6}" y="${22-i*5}" width="4.6" height="${i*5}" rx="1.8" opacity="${i<=n?1:.23}"/>`).join('')+'</svg>';
}
function gradeButton(origin){
  const s=S(),n=settings.difficulty;
  return `<button data-act="difficulty" data-origin="${origin}" class="grade-pill" style="--tone:${DIAL_COLORS[n]}" aria-haspopup="dialog">${difficultyMark(n)}${s.difficulty} · ${s.modes[n]} <span>⌄</span></button>`;
}
let choosing=null;
function showDifficulty(origin){
  stopVoice();
  const s=S(),zh=settings.lang==='zh',n=settings.difficulty;
  choosing={origin,draft:n};
  const summaries=zh?['','数数、简单加减、认整点','加减法、比大小、认半点','两位数、找规律、算时间','进位退位、倒序、认刻钟']:
    ['','Counting, sums and whole hours','Compare, add and read half hours','Tens, patterns and time','Regrouping and quarter hours'];
  const samples=['','3 + 4','9 + 6',settings.maxNum<50?'12 + 5':'23 + 15',
    settings.maxNum===20?'16 − 8':settings.maxNum===50?'42 − 17':'72 − 38'];
  choosing.examples=samples;
  const cards=[1,2,3,4].map(i=>`<button class="grade-card" data-act="pick-mode" data-mode="${i}" aria-pressed="${n===i}" style="--tone:${DIAL_COLORS[i]}">
    <canvas width="144" height="164" aria-hidden="true"></canvas>
    <span class="mode-title">${s.modes[i]} <small>${fmt(s.within,{n:numberLimit(i)})}</small></span>
    <span class="mode-math">${samples[i]} = ?</span>
    <span class="mode-words">${summaries[i]}</span><i aria-hidden="true">✓</i></button>`).join('');
  const note=origin==='pause'?(zh?'已作答的题保留，新难度从未作答的题开始。':'Only unanswered questions will change.'):
    (zh?'选一档试试，暂停时也能换。':'You can change this any time from Pause.');
  const cap=settings.maxNum<100?(zh?'家长设置的计算上限为 '+settings.maxNum+'。':'Parent limit is '+settings.maxNum+'.'):'';
  showOverlay(`<div class="card grade-picker" role="dialog" aria-modal="true" aria-labelledby="grade-h">
    <h2 id="grade-h">${zh?'选择题目难度':'Choose a difficulty'}</h2>
    <div class="grade-deck">${cards}</div>
    <button class="grade-auto" style="--tone:${DIAL_COLORS[0]}" data-act="pick-mode" data-mode="0" aria-pressed="${n===0}">
      ${difficultyMark(0)}<b>${zh?'自动调节':'Auto'}</b>
      <span>${zh?'连对 3 题提高难度，连错 2 题降低难度':'Move up after 3 correct first tries, down after 2 misses.'}</span><i aria-hidden="true">✓</i>
    </button>
    <p class="mode-note">${cap} ${note}</p>
    <div><button data-act="cancel-mode" class="ghost">${icon('back')}${s.back}</button>
    <button data-act="use-mode" class="big">${zh?'选好了':'Confirm'}</button></div></div>`);
  for(const c of overlay.querySelectorAll('.grade-card canvas')){
    const i=+c.parentElement.dataset.mode-1,prev=ctx;
    ctx=c.getContext('2d');ctx.scale(1.65,1.65);
    try{drawBunny(45,91,1,{hero:i,portrait:true,scarf:[4,0,2,1][i],scale:.98,t:14,mood:i===3?'happy':''});}
    finally{ctx=prev;}
  }
  overlay.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
}
function pickMode(b){
  const draft=+b.dataset.mode;
  choosing.draft=draft;
  for(const opt of overlay.querySelectorAll('[data-mode]'))opt.setAttribute('aria-pressed',String(b===opt));
  b.focus({preventScroll:true});
  stopVoice();
  if(!draft||!levelOf('voice'))return;
  const formula=choosing.examples[draft], [left,op,right]=formula.split(' ');
  const kind=op==='+'?'add':'sub';
  if(settings.topics[kind])sayLine(quizLines({kind,tokens:[N(+left),OP(op),N(+right)]}),formula+' = ?',3);
}
function closeDifficulty(apply){
  if(!choosing)return;
  stopVoice();
  const {origin,draft}=choosing; choosing=null;
  if(apply&&draft!==settings.difficulty){
    settings.difficulty=validDifficulty(draft);saveSettings();
    if(origin==='pause'){
      // A challenge can have been prepared offscreen. Keep the first-attempt record
      // and the physical state of a boss round, gate or bridge already in progress.
      for(const ch of lv.challenges){
        if(!ch.q||ch.solved||ch.wait>0||ch.attempts)continue;
        if(ch.type==='boss')ch.reviewed?.pop();
        ch.q=null; ch.announced=false;ch.showHint=false;ch.rounds=0;ch.served=0;
        ch.hintT=undefined;ch.panelT=undefined;
      }
      repeatAfterPause=false;
    }
  }
  if(origin==='pause')pauseCard();
  else if(origin==='map')showLevels();
  else if(origin==='drills')showDrills();
  else showMenu();
  overlay.querySelector('[data-act=difficulty]')?.focus({preventScroll:true});
}
// ====================== UI overlays ======================
function showOverlay(html, clear = false) { overlay.innerHTML = html; overlay.classList.remove('hidden'); overlay.classList.toggle('clear', clear); }
function hideOverlay() { overlay.classList.add('hidden'); overlay.innerHTML = ''; }
function setHud(on) {
  hud.classList.toggle('hidden', !on);
  touchUI.classList.toggle('hidden', !on || !isTouch);
  for (const b of hud.querySelectorAll('button')) {
    if (!b.querySelector('svg')) b.innerHTML = icon(b.dataset.act);
    b.title = b.dataset.act === 'voice' ? S().repeatVoice : S().pause;
    b.setAttribute('aria-label', b.title);
  }
  if (!on) clearControls();
}
// The three clovers per level persist across runs.
const cloverCount = i => [0, 1, 2].filter(k => (progress.clovers[i] || 0) & (1 << k)).length;
const totalClovers = () => LEVELS.reduce((a, L, i) => a + cloverCount(i), 0);
const SCARF_NEED = [0, 3, 6, 9, 12, 15]; // clovers needed for each scarf
const SCARF_CSS = ['#26c6da', '#ff7043', '#ab47bc', '#ffca28', '#66bb6a', 'linear-gradient(90deg,#ef5350,#ffa726,#ffee58,#66bb6a,#42a5f5,#ab47bc)'];

function icon(name) {
  const paths = {
    play:'<path fill="currentColor" stroke="currentColor" d="M7 4q0-2 2-1l13 8q1 1 0 2L9 21q-2 1-2-1Z"/>',
    map:'<path d="M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3z M8 2v17m8 3V5"/>',
    paw:'<g fill="currentColor" stroke="none"><ellipse cx="4" cy="10" rx="2.5" ry="3.4"/><ellipse cx="9.4" cy="5.7" rx="2.5" ry="3.4"/><ellipse cx="15.5" cy="5.7" rx="2.5" ry="3.4"/><ellipse cx="20.6" cy="10.6" rx="2.5" ry="3.4"/><path d="M5 18q7-15 14 0c1 7-5 3-7 3s-8 4-7-3z"/></g>',
    gear:'<circle cx="12" cy="12" r="7.3" stroke-width="3"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" stroke-width="3.5"/>',
    globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.3" ry="10"/><path d="M2 12h20"/>',
    pause:'<path stroke-width="5" d="M7 5v14M17 5v14"/>',
    music:'<path d="M8 17V6l13-3v12M8 10l13-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5" fill="currentColor"/><ellipse cx="18" cy="16" rx="3" ry="2.5" fill="currentColor"/>',
    voice:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 4q7 8 0 16"/>',
    back:'<path d="M21 12H3l8-8m-8 8 8 8"/>'
  };
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2">'+paths[name]+'</svg>';
}
function showMenu() {
  stopSceneAudio(); setMix(); warmVoice();
  state = 'menu'; iris = null; menuView = 'title'; lv = null; setHud(false);
  const s = S();
  document.title = s.title; document.documentElement.lang = settings.lang==='zh'?'zh-CN':'en';
  showOverlay(`<div class="title" aria-label="${s.title}">
    <a class="studio" href="../index.html">${icon('paw')} Btuu Studio</a>
    <div class="options">${gradeButton('title')}<button data-act="lang">${icon('globe')}${settings.lang==='zh'?'English':'中文'}</button>
    <button data-act="parents">${icon('gear')}${s.parents}</button></div>
    <div class="actions">
      <button class="big" data-act="play">${icon('play')}${s.play}</button>
      <div><button data-act="levels">${icon('map')}${s.levels}</button>
      <button data-act="wardrobe">${icon('paw')}${s.wardrobe}</button></div>
      <div class="newpaths"><button data-act="chapter" data-page="1">✦ ${s.chapters[1]}</button><button data-act="drills">${s.drill}</button></div>
    </div>
    <div class="controls">${isTouch ? (settings.lang==='zh'?'左手移动 · 右手跳跃 · 长按滑翔':'Move on the left · Jump on the right · Hold to glide') : s.controls}</div>
    <span class="version">v${VERSION}</span>
  </div>`, true);
}
let mapChapter=progress.chapter===1?1:0;
const chapterLimit=page=>settings.unlockAll?CHAPTER_SIZE:clamp(page?progress.voyage:progress.unlocked,1,CHAPTER_SIZE);
function showLevels(page=mapChapter) {
  stopSceneAudio(); setMix(); mapChapter=page===1?1:0;
  if(mapChapter){loadArt('lantern'); loadArt('archipelago');} else loadArt('clouds');
  state='menu'; iris=null; menuView='map'; lv=null; setHud(false);
  const s=S(),base=CHAPTER_SIZE*mapChapter,unlocked=chapterLimit(mapChapter);
  const nodes=MAP_NODES.map(([x,y],i)=>{
    const li=base+i,lock=i>=unlocked,label=(li+1)+'. '+s.levelNames[li]+' · '+s.levelTags[li]+(lock?' · '+s.locked:'');
    return `<button class="node" style="left:${x-90}px;top:${y-97}px" title="${label}" aria-label="${label}" ${lock?'disabled':'data-act="start" data-li="'+li+'"'}></button>`;
  }).join('');
  const pages=s.chapters.map((name,i)=>`<button data-act="chapter" data-page="${i}" aria-pressed="${i===mapChapter}">${i+1} · ${name}</button>`).join('');
  showOverlay(`<div class="map"><div class="chapters">${pages}</div>${nodes}
    ${gradeButton('map')}
    <button class="ghost mapback" data-act="menu">← ${s.back}</button>
    <button class="mapdrill" data-act="drills">${icon('paw')}${s.drill}</button>
    <span class="maptotal" style="right:15px;top:18px;bottom:auto;color:#90551e">★ ${settings.lang==='zh'?'旅行印章':'Stamps'} ${stampCount()} / 10</span>
    <span class="maptotal">🍀 ${fmt(s.totalClovers,{n:totalClovers()})}</span></div>`,true);
}
function showDrills(){
  stopSceneAudio();setMix();state='menu';lv=null;iris=null;menuView='map';setHud(false);
  const s=S(),badges=['＋','−','⋯','△','≷','10','◷','🍪','<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#ffca34" stroke="#fff3b6" stroke-width="2"/><circle cx="16" cy="16" r="11" fill="none" stroke="#ce7818"/><path fill="#b35c1b" d="M16 7l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1Z"/></svg>'];
  const options=TOPICS.map((k,i)=>`<button data-act="drill" data-topic="${k}" ${settings.topics[k]?'':'disabled'}>
    <i aria-hidden="true">${badges[i]}</i>${s.topicNames[i]}</button>`).join('');
  showOverlay(`<div class="card drills"><h2>${s.drill}</h2><p class="sub">${s.drillIntro} ${gradeButton('drills')}</p>
    <div class="subjects">${options}</div>
    <button class="ghost" data-act="levels">${icon('map')}${s.map}</button>
    <button class="ghost" data-act="menu">← ${s.back}</button></div>`);
}
function showWardrobe() {
  state='menu'; lv=null; menuView='wardrobe'; setHud(false);
  const s = S(), have = totalClovers();
  const heroes = HEROES.map((h, i) => `<button class="hero ${settings.hero === i ? 'on' : ''}" data-act="hero" data-i="${i}" aria-label="${s.heroNames[i]}"><canvas data-hero="${i}" width="192" height="192"></canvas><span>${settings.hero === i ? '✔ ' : ''}${s.heroNames[i]}</span></button>`).join('');
  const items = SCARVES.map((c, i) => {
    const lock = have < SCARF_NEED[i];
    return `<button class="scarf ${settings.scarf === i ? 'on' : ''}" ${lock ? 'disabled' : `data-act="scarf" data-i="${i}"`}><i style="background:${SCARF_CSS[i]}"></i><span>${lock ? '🔒 ' + fmt(s.needClovers, { n: SCARF_NEED[i] - have }) : settings.scarf === i ? '✔' : '&nbsp;'}</span></button>`;
  }).join('');
  showOverlay(`<div class="card wide outfits"><h2>${icon('paw')} ${s.pickHero}</h2>
    <div class="heroes">${heroes}</div>
    <h3>${s.scarfTitle}</h3><p class="sub">${fmt(s.totalClovers, { n: have })} · ${s.wardrobeTip}</p>
    <div class="scarves">${items}</div><button class="ghost" data-act="menu">← ${s.back}</button><button class="big" data-act="play">${icon('play')}${s.play}</button></div>`);
  // portraits are drawn with the game's own art code
  overlay.querySelectorAll('canvas[data-hero]').forEach(c => {
    const i = +c.dataset.hero, g = c.getContext('2d'), prev = ctx;
    g.scale(2, 2); ctx = g;
    try { drawBunny(48, 89, 1, { portrait: true, hero: i, t: 20, scale: 0.98, mood: settings.hero === i ? 'happy' : '' }); } finally { ctx = prev; }
  });
}
function mixerPanel() {
  const zh=settings.lang==='zh';
  const names=zh?['语音','音效','音乐']:['Voice','Effects','Music'];
  const icons=['voice','paw','music'];
  const rows=audioChannels.map((k,i)=>{
    const off=!settings[k], v=Math.round(levelOf(k)*100);
    const title=(zh?'试听':'Preview ')+names[i];
    return `<div class="fader ${k}"><button data-act="sample" data-channel="${k}" aria-label="${title}" title="${title}" ${off||!v?'disabled':''}>${icon(icons[i])}${names[i]}</button>
      <input type="range" min="0" max="100" step="5" data-level="${k}" aria-label="${names[i]}" value="${v}" ${off?'disabled':''}>
      <output>${off?(zh?'已关':'Off'):v+'%'}</output></div>`;
  }).join('');
  return `<div class="mixer">${rows}</div><p class="mix-tip">${zh?'点左边的图标试听':'Tap a sound icon to preview'}</p>`;
}
function previewChannel(k) {
  if (!levelOf(k) || state!=='paused' || !audio()) return;
  stopSceneAudio(); setMix();
  if (k==='voice') sayLine('hello',settings.lang==='zh'?'嗨，一起去冒险吧！':"Let's go on an adventure!",3);
  if (k==='sound') sfx.correct();
  if (k==='music') {music.demoStep=0;music.preview=actx.currentTime+5;musicTick();}
}
overlay.addEventListener('input',e=>{
  const el=e.target, k=el.dataset.level;
  if (state!=='paused' || !audioChannels.includes(k) || !settings[k]) return;
  const v=clamp(+el.value,0,100);
  settings[k+'Level']=v; el.nextElementSibling.value=v+'%';
  el.previousElementSibling.disabled=v===0;
  if (!v && k==='voice') stopVoice();
  setMix(); saveSettings();
});
overlay.addEventListener('change',e=>{
  const k=e.target.dataset.level;
  if (audioChannels.includes(k)) previewChannel(k);
});
let repeatAfterPause=false;
function showPause() {
  if (state !== 'play') return;
  repeatAfterPause=!!(dialogue && activeCh?.q && !activeCh.solved && !activeCh.wait);
  stopSceneAudio();
  state = 'paused'; setHud(false);
  pauseCard();
}
function pauseCard(){
  const s=S();
  showOverlay(`<div class="card break"><h2>${icon('pause')}${s.paused}</h2>
    <p class="sub">${lv.practice?s.drill+" · "+s.topicNames[TOPICS.indexOf(lv.practice)]:(lv.li+1)+" · "+s.levelNames[lv.li]} ${gradeButton('pause')}</p>
    ${mixerPanel()}
    <div><button class="big" data-act="resume">▶ ${s.resume}</button></div>
    <div><button data-act="restart">↻ ${s.restart}</button><button data-act="levels">${icon('map')}${s.map}</button></div>
    <button class="ghost" data-act="menu">${icon('back')}${settings.lang==='zh'?'回到首页':'Main menu'}</button></div>`);
}
function resume() {
  if (state!=='paused') return;
  audio(); stopSceneAudio(); setMix(); state='play'; hideOverlay(); setHud(true);
  if (repeatAfterPause) readQuiz(activeCh,false,activeCh?.showHint);
  repeatAfterPause=false;
}
function showDone(stars, ok, n) {
  const s = S();
  const misses = run.results.filter(r => !r.ok);
  const list = misses.length
    ? `<p><b>${s.mistakes}</b></p><ul class="miss">${misses.map(m => `<li>${m.label} → <b>${m.answer}</b></li>`).join('')}</ul>`
    : `<p class="good">${s.noMistakes}</p>`;
  const mins = Math.floor(session.playSec / 60);
  const tired = settings.sessionMin > 0 && mins >= settings.sessionMin;
  const hasNext = !run.practice && run.li + 1 < LEVELS.length;
  const flowerName = settings.lang==='zh'?'花束':'Bouquets';
  const stats = [[flowerName,run.bouquets+' / '+lv.trails.length],[s.carrotsGot,run.carrots],
    [s.accuracy,ok+' / '+n],[s.clovers,cloverCount(run.li)+' / 3']];
  if(run.practice) stats.pop();
  showOverlay(`<div class="card results"><h2>${run.practice?s.drillDone:s.doneTitle}${run.seal?'  ★':''}</h2>
    <div class="stars">${[0,1,2].map(i=>`<i class="${i<stars?'won':''}" style="--i:${i}">★</i>`).join('')}</div>
    <div class="tally ${run.practice?'short':''}">${stats.map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>
    ${list}
    ${tired ? `<p class="rest">😴 ${fmt(s.rest, { m: mins })}</p>` : ''}
    <div>${!tired && run.practice ? `<button class="big" data-act="drills">${s.drill}</button>` : !tired && hasNext ? `<button class="big" data-act="start" data-li="${run.li + 1}">▶ ${s.next}</button>` : ''}</div>
    <div>${!tired ? `<button data-act="restart">↻ ${s.replay}</button>` : ''}<button data-act="levels">${icon('map')}${s.map}</button></div></div>`);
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
  const topics = TOPICS.map((k,i)=>[k,s.topicNames[i]]);
  const rows = topics.map(([k, label]) => {
    const st = progress.stats[k] || { n: 0, ok: 0 };
    return `<tr><td>${label}</td><td>${st.n}</td><td>${st.n ? Math.round(st.ok / st.n * 100) + '%' : '—'}</td></tr>`;
  }).join('');
  showOverlay(`<div class="card parent"><h2>👪 ${s.parents}</h2>
    <form id="pform" class="grid">
      <div><b>${s.sLang}</b>${opt('lang', 'zh', settings.lang, '中文')}${opt('lang', 'en', settings.lang, 'English')}</div>
      <div><b>${s.sMax}</b>${[20, 50, 100].map(n => opt('maxNum', n, settings.maxNum, fmt(s.within, { n }))).join('')}</div>
      <div class="checktopics"><b>${s.sTopics}</b>${topics.map(([k, l]) => chk('t_' + k, settings.topics[k], l)).join('')}</div>
      <div><b>${s.sSession}</b>${[0, 10, 20, 30].map(m => opt('sessionMin', m, settings.sessionMin, m ? m + ' ' + s.min : s.off)).join('')}</div>
      <div><b>${s.sVoice} / ${s.sSound}</b>${chk('voice', settings.voice, s.sVoice)}${chk('sound', settings.sound, s.sSound)}${chk('music', settings.music, s.sMusic)}${chk('unlockAll', settings.unlockAll, s.sUnlock)}</div>
      <div class="topicreport"><b>${s.report}</b><table class="rep"><tr><th>${s.rTopic}</th><th>${s.rTotal}</th><th>${s.rFirst}</th></tr>${rows}</table>
        <label class="parent-mode">${s.difficulty} <select name="difficulty">${s.modes.map((name,i)=>'<option value="'+i+'" '+(i===settings.difficulty?'selected':'')+'>'+name+(i===0?' '+progress.diff+'/3':'')+'</option>').join('')}</select></label></div>
    </form>
    <div><button class="big" data-act="save">✔ ${s.save}</button><button class="ghost" data-act="reset">${s.sReset}</button><button class="ghost" data-act="menu">← ${s.back}</button></div></div>`);
}
function saveParents() {
  const f = document.getElementById('pform'); if (!f) return;
  const fd = new FormData(f);
  settings.lang = fd.get('lang') || settings.lang;
  settings.maxNum = +fd.get('maxNum') || 100;
  settings.difficulty=validDifficulty(+fd.get('difficulty'));
  settings.sessionMin = +fd.get('sessionMin') || 0;
  for (const k of TOPICS) settings.topics[k] = fd.get('t_' + k) === 'on';
  if (!Object.values(settings.topics).some(Boolean)) settings.topics.add = true;
  settings.voice = fd.get('voice') === 'on'; settings.sound = fd.get('sound') === 'on'; settings.music = fd.get('music') === 'on'; settings.unlockAll = fd.get('unlockAll') === 'on';
  saveSettings();
  showMenu();
}

overlay.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  audio();
  const act = b.dataset.act;
  const retainFocus = e.detail === 0 && (act === 'hero' || act === 'scarf');
  if (act!=='hero' && act!=='sample') sfx.select();
  switch (act) {
    case 'difficulty': showDifficulty(b.dataset.origin);break;
    case 'pick-mode': pickMode(b);break;
    case 'cancel-mode': closeDifficulty(false);break;
    case 'use-mode': closeDifficulty(true);break;
    case 'sample': previewChannel(b.dataset.channel); break;
    case 'play': {
      const page=progress.chapter===1?1:0;
      startLevel(page*CHAPTER_SIZE+(settings.unlockAll?0:chapterLimit(page)-1)); break;
    }
    case 'chapter': showLevels(+b.dataset.page); break;
    case 'drills': showDrills(); break;
    case 'drill': {
      const topic=b.dataset.topic;
      if(settings.topics[topic]) startLevel([0,1,2,3,5,6,7,8,9][TOPICS.indexOf(topic)],topic);
      break;
    }
    case 'levels': showLevels(); break;
    case 'menu': showMenu(); break;
    case 'wardrobe': showWardrobe(); break;
    case 'scarf': settings.scarf = +b.dataset.i; saveSettings(); showWardrobe(); break;
    case 'hero': settings.hero = clamp(+b.dataset.i | 0, 0, HEROES.length - 1); saveSettings(); sfx.jump(); showWardrobe(); sayLine('hero'+settings.hero,S().heroNames[settings.hero]); break;
    case 'parents': showParentGate(); break;
    case 'lang': settings.lang = settings.lang === 'zh' ? 'en' : 'zh'; saveSettings(); showMenu(); break;
    case 'start': startLevel(+b.dataset.li); break;
    case 'resume': resume(); break;
    case 'restart': startLevel(lv.li,lv.practice); break;
    case 'gate-ok': {
      const v = +(document.getElementById('gate-in') || {}).value;
      if (v === gateAns) showParents(); else document.getElementById('gate-msg').textContent = S().wrongGate;
      break;
    }
    case 'save': saveParents(); break;
    case 'reset': progress = defaultProgress(); mapChapter=0; saveProgress(); showParents(); break;
  }
  if (retainFocus) overlay.querySelector('[data-act='+act+'].on')?.focus();
});
overlay.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'gate-in') { e.preventDefault(); overlay.querySelector('[data-act=gate-ok]').click(); } });
hud.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'voice' && activeCh?.q) {audio(); readQuiz(activeCh,false,activeCh.showHint);}
  if (b.dataset.act === 'pause') showPause();
  b.blur();
});

// ====================== input ======================
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyK'];
const GAME_KEYS = JUMP_KEYS.concat(['ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyA', 'KeyD']);
window.addEventListener('keydown', e => {
  if(choosing && (e.code==='Escape'||e.code==='KeyP')){
    e.preventDefault();closeDifficulty(false);return;
  }
  if(e.target?.tagName==='SELECT')return;
  if (e.target?.tagName==='INPUT' && !(e.code==='Escape' && state==='paused')) return;
  if (state === 'play' && GAME_KEYS.includes(e.code)) e.preventDefault();
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (state === 'play') showPause();
    else if (state === 'paused') resume();
    else if (e.code === 'Escape' && state === 'menu' && !overlay.querySelector('.title')) showMenu();
    return;
  }
  if (state !== 'play' && e.code.startsWith('Arrow') && !overlay.querySelector('#pform')) {
    const options = [...overlay.querySelectorAll('button[data-act]:not(:disabled)')];
    if(options.length) {
      e.preventDefault();
      const i=options.indexOf(document.activeElement);
      const dir=e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1;
      const preferred=overlay.querySelector('[data-act=play], [data-act=resume], [data-mode][aria-pressed=true], .hero.on, .node:not(:disabled)');
      (i<0 ? preferred||options[0] : options[(i+dir+options.length)%options.length]).focus();
    }
    return;
  }
  if (state === 'menu' && menuView === 'title' && overlay.querySelector('.title') &&
      e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A' && !e.repeat && ['Enter','Space'].includes(e.code)) {
    e.preventDefault(); overlay.querySelector('[data-act=play]').click(); return;
  }
  if (state !== 'play') return;
  if (JUMP_KEYS.includes(e.code) && !e.repeat) jumpQueued = true;
  keys[e.code] = true;
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
const isTouch = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
const pointers = new Map();
function clearControls() {
  walkTo = null; jumpQueued = false;
  for (const k in keys) keys[k] = false;
  for (const k in touch) touch[k] = false;
  pointers.clear();
  touchUI.querySelectorAll('.on').forEach(el => el.classList.remove('on'));
  if (player) player.jumpBuf = 0;
}
function loseFocus() {
  clearControls();
  if (state==='play') showPause();
  else {stopSceneAudio(); if (state!=='paused') setMix();}
}
window.addEventListener('blur', loseFocus);
document.addEventListener('visibilitychange', () => { if (document.hidden) loseFocus(); });

// Track fingers independently. A held direction can slide across the rocker.
function syncPad() {
  const down = new Set(pointers.values());
  for (const el of touchUI.querySelectorAll('[data-k]')) {
    const k = el.dataset.k;
    touch[k] = down.has(k);
    el.classList.toggle('on', touch[k]);
  }
}
touchUI.addEventListener('pointerdown', e => {
  const btn = e.target.closest('[data-k]');
  if (!btn || state !== 'play') return;
  e.preventDefault(); audio();
  btn.setPointerCapture(e.pointerId);
  const k = btn.dataset.k;
  if (k === 'jump') jumpQueued = true;
  pointers.set(e.pointerId, k); syncPad();
});
touchUI.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId) || pointers.get(e.pointerId) === 'jump') return;
  const rect = touchUI.querySelector('[data-k=right]').getBoundingClientRect();
  pointers.set(e.pointerId, e.clientX < rect.left ? 'left' : 'right'); syncPad();
});
for (const eventName of ['pointerup','pointercancel','lostpointercapture']) {
  touchUI.addEventListener(eventName, e => { if (pointers.delete(e.pointerId)) syncPad(); });
}
function choiceAt(e) {
  const ch = activeCh;
  if (state !== 'play' || !ch?.q || ch.solved || ch.wait > 0 ||
      player.y + player.h > GY * T + 1 || cine) return null;
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * VW / rect.width + Math.round(cam.x);
  const py = (e.clientY - rect.top) * VH / rect.height;
  for (const [key, info] of lv.blocks) {
    if (info.ch !== ch || info.state === 'wrong') continue;
    const [tx,ty] = key.split(',').map(Number);
    const x = (tx + 0.5) * T;
    if (Math.abs(x - px) < 39 && Math.abs((ty + 0.5) * T - py) < 39) return {x, ch, ttl: 150};
  }
  return null;
}
canvas.addEventListener('pointermove', e => { canvas.style.cursor = extraTarget(e)||choiceAt(e) ? 'pointer' : ''; });
canvas.addEventListener('pointerdown', e => {
  const action=extraTarget(e);
  if(action) { e.preventDefault(); audio(); action(); return; }
  const dest = choiceAt(e);
  if (!dest) return;
  e.preventDefault(); audio(); sfx.select(); walkTo = dest;
  ring(dest.x, 6.5 * T, '#fff3a0', 21);
});

// ====================== layout & loop ======================
// The game is laid out at 1024x576 and scaled with CSS; the canvas backing store follows the real
// on-screen pixel size (capped) so it stays sharp on retina screens and big monitors.
let RES = 1;
function fit() {
  const s = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  wrap.style.transform = `translate(${(window.innerWidth - VW * s) / 2}px, ${(window.innerHeight - VH * s) / 2}px) scale(${s})`;
  const k = clamp(s * (window.devicePixelRatio || 1), 1, 2.5);
  if (Math.abs(k - RES) > 0.02) { RES = k; canvas.width = Math.round(VW * k); canvas.height = Math.round(VH * k); sprites.clear(); bgTheme = -1; }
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
  get event() { return event; }, get progress() { return progress; }, get run() { return run; }, get hearts() { return hearts; }, get cine() { return cine; },
  get cameraX() { return cam.x; },
  get audioState() {
    return {mixer, actx, dialogue, step:music.step, quizLines, clueLine, bankFor, bankPath, voiceBanksFor};
  },
  keys, showLevels, showDrills, showMenu, showWardrobe, get spriteCount() { return sprites.size; },
  pressJump() { jumpQueued = true; },
  step(n = 1, draw = true) { for (let i = 0; i < n; i++) update(); if (draw) render(); }, // deterministic stepping
};
})();
