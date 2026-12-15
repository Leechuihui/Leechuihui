/* 文字交互动效音：经典打字机（typewriter）音效，用 Web Audio 合成 */
let ctx = null;
let master = null;
let enabled = true;
let gestureSeen = false;   // 是否发生过真实用户手势（点击/触摸/按键）

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  // 浏览器只允许在真实用户手势之后出声；mousemove/scroll 不算手势。
  // 未见过手势时不调用 resume，避免控制台警告，也避免恢复时一次性爆音。
  if (gestureSeen && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/* 打字机字锤敲击：短促金属"咔哒" —— 噪声瞬态 + 两个共振峰 */
export function typeClack(pitch = 1) {
  if (!enabled) return;
  const c = ensure(); if (!c) return;
  if (c.state !== 'running') return;   // 未解锁时不排队，避免恢复时一次性爆音
  const t = c.currentTime;

  // 敲击瞬态：一小段噪声，带快速衰减
  const len = Math.floor(c.sampleRate * 0.03);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  }
  const src = c.createBufferSource();
  src.buffer = buf;

  // 金属谐振：带通 2~3kHz 的"嗒"
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 2400 * pitch;
  bp.Q.value = 1.6;

  const g = c.createGain();
  g.gain.setValueAtTime(0.55, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);

  src.connect(bp).connect(g).connect(master);
  src.start(t);
  // 已去掉低频"咚"，只保留清脆的金属"嗒"
}

/* 叮：点击花朵时的清脆铃声 */
export function ding() {
  if (!enabled) return;
  const c = ensure(); if (!c) return;
  if (c.state !== 'running') return;
  const t = c.currentTime;
  // 主音 + 高八度泛音，快速起音、柔和衰减
  [1760, 2640].forEach((f, i) => {
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(i === 0 ? 0.3 : 0.12, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    osc.connect(g).connect(master);
    osc.start(t); osc.stop(t + 0.72);
  });
}

/* 铃儿响叮当（Jingle Bells）旋律：单音"叮"，可调频率与时长 */
function bellNote(freq, dur, when) {
  const c = ctx; if (!c) return;
  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const osc2 = c.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.value = freq * 2.01;   // 金属泛音
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(0.22, when + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(g); osc2.connect(g); g.connect(master);
  osc.start(when); osc2.start(when);
  osc.stop(when + dur + 0.02); osc2.stop(when + dur + 0.02);
}

/* 播放一遍 Jingle Bells 副歌：叮叮当 叮叮当 铃儿响叮当 */
export function playJingle() {
  if (!enabled) return;
  const c = ensure(); if (!c) return;
  if (c.state !== 'running') return;
  const t0 = c.currentTime + 0.02;
  // Jingle Bells 旋律（E E E / E E E / E G C D E）
  const E = 659.25, G = 783.99, C = 523.25, D = 587.33;
  const seq = [
    [E, 0.18], [E, 0.18], [E, 0.36],
    [E, 0.18], [E, 0.18], [E, 0.36],
    [E, 0.18], [G, 0.18], [C, 0.24], [D, 0.18], [E, 0.42],
  ];
  let t = t0;
  seq.forEach(([f, d]) => { bellNote(f, d, t); t += d + 0.04; });
}

/* 回车铃：打字机换行时的"叮——" */
export function carriageBell() {
  if (!enabled) return;
  const c = ensure(); if (!c) return;
  if (c.state !== 'running') return;
  const t = c.currentTime;

  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 2100;
  const osc2 = c.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.value = 3150;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  osc.connect(g); osc2.connect(g); g.connect(master);
  osc.start(t); osc2.start(t);
  osc.stop(t + 0.52); osc2.stop(t + 0.52);
}

/* 兼容旧接口：马达/齿轮声改成打字机风格 */
export function motorStart() { typeClack(0.95); }
export function gearTick(pitch = 1) { typeClack(pitch); }
export function motorHum() { /* 打字机没有持续嗡鸣，留空 */ }

/* 首次真实用户手势时解锁音频上下文。
 * 注意：mousemove / scroll 不是用户手势，浏览器不会因此放行；
 * 必须有一次点击 / 触摸 / 按键，悬停本身无法解锁。 */
export function unlockAudio() {
  ensure();
  const EVENTS = ['pointerdown', 'touchend', 'touchstart', 'keydown', 'click'];
  function off() { EVENTS.forEach(ev => window.removeEventListener(ev, h)); }
  function h() {
    gestureSeen = true;
    ensure();
    if (!ctx) return;
    if (ctx.state === 'running') return off();
    // 在真实手势事件里 resume，浏览器才会放行
    ctx.resume().then(() => { if (ctx.state === 'running') off(); }).catch(() => {});
  }
  EVENTS.forEach(ev => window.addEventListener(ev, h, { passive: true }));
}

export function setAudioEnabled(v) { enabled = v; }
export function isAudioEnabled() { return enabled; }
