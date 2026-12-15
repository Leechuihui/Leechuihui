import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getLang, setLang, t, applyI18n, mountLangSwitch } from './i18n.js';
import { unlockAudio, typeClack } from './audio.js';

unlockAudio();   // 首次交互解锁音效

/* ------------------------------------------------------------------ *
 *  草地漫游 — 仿 theboringblog.ai 的 2.5D 场景
 *  · Blender 手绘草地模型（GLB）
 *  · 人物是场景中的 3D 实体（billboard），被前排草叶遮挡、在草地上投影
 *  · 滚轮拖动：镜头绕地形旋转，人物始终在中央
 * ------------------------------------------------------------------ */

/* ---------- 首页文字交互 ---------- */
function variation(opsz, wght, soft, wonk) {
  return `"opsz" ${opsz}, "wght" ${wght}, "SOFT" ${soft}, "WONK" ${wonk}`;
}

// 标题旁 5 只萤火虫（仅夜晚显示，字母划过时亮黄色）
const titleFireflies = [];
function buildTitleFireflies() {
  const box = document.querySelector('.title-fireflies');
  if (!box) return;
  for (let i = 0; i < 5; i++) {
    const f = document.createElement('span');
    f.className = 'title-firefly';
    f.style.setProperty('--fx', `${6 + Math.random() * 88}%`);
    f.style.setProperty('--fy', `${-30 + Math.random() * 160}%`);
    f.style.setProperty('--fd', `${0.4 + Math.random() * 1.4}s`);
    box.appendChild(f);
    titleFireflies.push(f);
  }
}
function flashFireflies(x) {
  if (!document.body.classList.contains('night')) return;
  titleFireflies.forEach((f) => {
    const fx = parseFloat(f.style.getPropertyValue('--fx'));
    const dist = Math.abs(fx - x);
    f.classList.toggle('lit', dist < 20);
  });
}
function clearFireflies() { titleFireflies.forEach(f => f.classList.remove('lit')); }

function splitLetters(el) {
  const text = el.textContent;
  el.textContent = '';
  let wordIndex = 0;
  // 记录哪些字母属于 "Quiet"，在其前面插入 really 前缀词
  const words = text.split(' ');
  const quietStart = words.slice(0, words.indexOf('Quiet')).join(' ').length + (words.indexOf('Quiet') > 0 ? 1 : 0);

  [...text].forEach((ch, i) => {
    // 在 "Quiet" 前插入隐藏的 really 词
    if (i === quietStart) {
      const rid = document.createElement('span');
      rid.className = 'really-extra really-mid';
      rid.setAttribute('aria-hidden', 'true');   // 对辅助技术/爬虫隐藏，标题保持干净
      rid.textContent = 'really';
      el.appendChild(rid);
    }
    const span = document.createElement('span');
    span.className = 'letter';
    span.textContent = ch === ' ' ? '\u00A0' : ch;
    span.style.animationDelay = `${i * 0.035}s`;
    if (ch === ' ') wordIndex++;

    const targetOpsz = 9 + Math.round(Math.random() * 135);
    const targetWght = 360 + Math.round(Math.random() * 180);
    const targetSoft = Math.round(Math.random() * 100);
    const wonk = Math.random() > 0.5 ? 1 : 0;
    span.dataset.opsz = targetOpsz;
    span.dataset.wght = targetWght;
    span.dataset.soft = targetSoft;
    span.dataset.wonk = wonk;
    span.style.fontVariationSettings = variation(9, targetWght, targetSoft, wonk);

    const reveal = () => {
      setTimeout(() => { span.style.fontVariationSettings = variation(targetOpsz, targetWght, targetSoft, wonk); }, i * 40);
    };
    if (document.body.classList.contains('ready')) reveal();
    else window.addEventListener('ready-scene', reveal, { once: true });

    span.addEventListener('mouseenter', () => {
      // 鼠标实时划到某个字母：只让这个字母弹跳并发声（不批量响全部）
      span.style.fontVariationSettings = variation(Math.min(144, targetOpsz + 45), Math.min(900, targetWght + 120), targetSoft, wonk);
      typeClack(0.85 + Math.random() * 0.35);
      span.classList.remove('bounce');
      void span.offsetWidth;
      span.classList.add('bounce');
      span.style.animationDelay = '0s';
    });
    span.addEventListener('mouseleave', () => {
      span.style.fontVariationSettings = variation(targetOpsz, targetWght, targetSoft, wonk);
    });
    span.addEventListener('animationend', () => {
      span.style.animation = 'none';
      span.style.opacity = '1';
    });
    el.appendChild(span);
  });
}

// 打字机：逐词打印副标题，柔和淡入
function typeWords(el) {
  const text = el.textContent.trim();
  el.textContent = '';
  // 按空格逐词打印，保留每个词后的空格
  const parts = text.split(/\s+/);
  const spans = [];
  parts.forEach((part, i) => {
    const span = document.createElement('span');
    span.className = 'typed-word';
    span.textContent = part + (i < parts.length - 1 ? ' ' : '');
    el.appendChild(span);
    spans.push(span);
  });
  const line = document.querySelector('.title-line');
  const start = () => {
    // 打字期间 temporarily 显示 really 和黄色问号（加载时不发声）
    if (line) line.classList.add('hovered');
    spans.forEach((sp, i) => setTimeout(() => {
      sp.classList.add('shown');
    }, 120 + i * 110));
    // 打印完成后收起，恢复平时正常字距
    const total = 120 + spans.length * 110 + 700;
    setTimeout(() => {
      if (line && !line.matches(':hover')) line.classList.remove('hovered');
    }, total - 500);
  };
  if (document.body.classList.contains('ready')) start();
  else window.addEventListener('ready-scene', start, { once: true });
}

function initText() {
  buildTitleFireflies();
  const title = document.querySelector('.hero h1');
  const desc = document.querySelector('.hero p');
  if (title) splitLetters(title);
  if (desc) typeWords(desc);

  const line = document.querySelector('.title-line');
  if (title && line) {
    let lastX = null;
    title.addEventListener('mousemove', (e) => {
      const letters = [...title.querySelectorAll('.letter')];
      let dir = 0;
      if (lastX !== null) dir = Math.max(-1, Math.min(1, (e.clientX - lastX) / 12));
      lastX = e.clientX;
      const ry = dir * 32;
      const R = title.getBoundingClientRect();
      const pct = ((e.clientX - R.left) / R.width) * 100;
      flashFireflies(pct);

      letters.forEach((sp) => {
        const r = sp.getBoundingClientRect();
        const dx = Math.abs((r.left + r.width / 2) - e.clientX);
        sp.classList.remove('active', 'near');
        sp.style.setProperty('--ry', `${ry}deg`);
        if (dx < r.width * 0.55 + 6) sp.classList.add('active');
        else if (dx < r.width * 2.2 + 20) sp.classList.add('near');
      });
    });
    line.addEventListener('mouseenter', () => {
      line.classList.add('hovered');
      typeClack(0.9);   // 鼠标靠近标题即响一声，无需点击
    });
    line.addEventListener('mouseleave', () => {
      lastX = null;
      line.classList.remove('hovered');
      title.querySelectorAll('.letter').forEach(sp => sp.classList.remove('active', 'near'));
      clearFireflies();
    });
  }
}
initText();

const stage   = document.getElementById('stage');

const hint    = document.getElementById('hint');
const trackThumb = document.querySelector('.track-thumb');
const trackSeg   = document.querySelector('.track-seg');

/* 首页语言与咨询交互 */
applyI18n();
mountLangSwitch(document.querySelector('.topbar nav'));
window.addEventListener('langchange', () => {
  applyI18n();
  document.getElementById('sun-toggle').title = t(document.body.classList.contains('night') ? 'sun.up' : 'sun.down');
});

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- 渲染器 ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
// 手机端降低像素比以减轻 GPU 负担、提升流畅度
const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
renderer.setPixelRatio(isMobile ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min((window.devicePixelRatio || 1) * 1.5, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;      // 与 Blender Standard 一致
renderer.toneMappingExposure = 0.62;   // 夜晚：降低曝光
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, window.innerWidth / window.innerHeight, 0.05, 500);

/* ---------- 光照 ---------- */
// 昼夜光照（颜色/强度随 dayValue 插值）
const ambient = new THREE.AmbientLight(0xfaf9f5, 0.7);
scene.add(ambient);
const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d8cf, 1.1);
scene.add(hemi);

const sunDay = new THREE.Color(0xffe5ad);
const sunNight = new THREE.Color(0xaac6ff);
const sun = new THREE.DirectionalLight(0xffe5ad, 3.0);
sun.position.set(-8, 18, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -12;
sun.shadow.camera.right = 12;
sun.shadow.camera.top = 12;
sun.shadow.camera.bottom = -12;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
scene.add(sun);

const fill = new THREE.DirectionalLight(0xc7e0ff, 1.1);
fill.position.set(12, 6, -14);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffd394, 1.2);
rim.position.set(6, 10, 16);
scene.add(rim);
// 人物附近一点暖色灯光，夜色中形成冷暖对比
const warmGlow = new THREE.PointLight(0xffb26b, 0, 9, 2);
warmGlow.position.set(0, 1.6, 1.2);
scene.add(warmGlow);

/* ---------- 昼夜状态 ---------- */
// 默认进入always白天：清除旧的夜间记忆
localStorage.removeItem('qc-theme');
const savedTheme = 'day';
let dayTarget = 1, dayValue = 1;
// 3 秒昼夜过渡状态
let dayFrom = dayTarget, dayAnimStart = 0;
const DAY_DURATION = 3000;   // 毫秒
function smoothstep01(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
if (savedTheme === 'night') document.body.classList.add('night');
const uDayUniform = { value: dayValue };
const skyDusk = document.querySelector('.sky-dusk');
const skyNight = document.querySelector('.sky-night');
const sunToggle = document.getElementById('sun-toggle');
if (sunToggle && savedTheme === 'night') sunToggle.title = 'Bring the sun back up';
sunToggle && sunToggle.addEventListener('click', () => {
  dayFrom = dayValue;                       // 从当前值开始，避免跳变
  dayAnimStart = performance.now();
  dayTarget = dayTarget > 0.5 ? 0 : 1;
  const night = dayTarget < 0.5;
  sunToggle.title = night ? 'Bring the sun back up' : 'Put the sun down';
  document.body.classList.toggle('night', night);
  localStorage.setItem('qc-theme', night ? 'night' : 'day');
});

/* ---------- 镜头状态 ---------- */
const view = {
  azimuth: 0.18, tAzimuth: 0.18,
  polar:   1.40, tPolar:   1.40,
  radius:  26,   tRadius:  26,
};
let center = new THREE.Vector3(0, 0.2, 0);
let radiusMin = 7, radiusMax = 70, homeRadius = 30;

/* ---------- 风 ---------- */
const uTime = { value: 0 };
const uWind = { value: 1 };
// 人物脚下位置：附近的草叶会被压低，避免穿过人物
const uCharPos = { value: new THREE.Vector2(0, 1.2) };
// 鼠标在草地上的位置：经过时把草向两侧扒开
const uMousePos = { value: new THREE.Vector2(0, 0) };
const uMouseStrength = { value: 0 };

/* ---------- 人物（3D 实体） ---------- */
// 裁切归一化后每张图的 宽/高 比例，保证实体宽高比与图片一致
const CHAR_RATIOS = [
  1.644, 1.221, 1.621, 1.559, 1.455, 1.823, 1.412, 1.772, 1.697,
  1.802, 1.884, 1.590, 1.122, 1.821, 1.597, 1.527, 2.143, 1.963,
  1.742, 3.085, 2.994, 1.844, 2.038, 1.754, 2.032,
];
const BASE_HEIGHT = 1.75;  // 人物再缩小，锁进草丛里
const MAX_WIDTH   = 3.8;   // 超宽插画限制宽度，避免某几张显得过大
const GROUND_Y    = 0.62;  // 人物坐在草丛下层，下半身没入草丛
// 人物放在地形正中心
const CHAR_OFFSET = new THREE.Vector3(0, 0, 1.2);
let charIndex = 0;         // 默认第 1 张

const texLoader = new THREE.TextureLoader();
// 人物插画不受光照影响，并用两张纹理交叉混合实现平滑过渡
const charUniforms = {
  uTexA: { value: null },
  uTexB: { value: null },
  uMix:  { value: 0 },
  uDay:  { value: 1 },
  uCharIndex: { value: 0 },
};
const charMaterial = new THREE.ShaderMaterial({
  uniforms: charUniforms,
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uTexA;
    uniform sampler2D uTexB;
    uniform float uMix;
    uniform float uDay;
    uniform float uCharIndex;
    varying vec2 vUv;
    void main() {
      vec4 a = texture2D(uTexA, vUv);
      vec4 b = texture2D(uTexB, vUv);
      vec4 c = mix(a, b, uMix);
      if (c.a < 0.5) discard;
      // 人物插画默认保持原色；只有第17张（索引16）在夜晚降低亮度
      float night = 1.0 - uDay;
      float isChar17 = 1.0 - step(0.5, abs(uCharIndex - 16.0));
      vec3 col = c.rgb * mix(1.0, 0.55, night * isChar17);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }
  `,
  side: THREE.DoubleSide,
  transparent: false,
});
const charMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), charMaterial);
charMesh.visible = false;   // 等草地模型就绪后与草地同时显现
charMesh.castShadow = false;   // 插画本身不受光影，也不投影到草地
charMesh.receiveShadow = false;
charMesh.renderOrder = 1;
scene.add(charMesh);

// 人物脚下的柔和接触阴影（贴在草地上）
function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(46,48,32,0.52)');
  g.addColorStop(0.45, 'rgba(46,48,32,0.28)');
  g.addColorStop(1, 'rgba(46,48,32,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const groundShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false, opacity: 0.9 })
);
groundShadow.rotation.x = -Math.PI / 2;
groundShadow.renderOrder = 0;
groundShadow.visible = false;   // 与人物、草地同时显现
scene.add(groundShadow);

// 落叶直接使用 Blender 模型里的 Floating_Leaves（带原始动画）

let charTransition = 1;   // 1 = 过渡结束
let fromSize = { w: 1, h: 1 }, toSize = { w: 1, h: 1 };

// 预加载全部纹理，滚动时可以逐帧瞬间切换（带时间戳避免浏览器缓存旧图）
const CHAR_CACHE_BUST = `?v=${Date.now()}`;
const charTextures = new Array(CHAR_RATIOS.length).fill(null);
for (let i = 0; i < CHAR_RATIOS.length; i++) {
  texLoader.load(`./assets/chars/char_${String(i + 1).padStart(2, '0')}.png${CHAR_CACHE_BUST}`, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    charTextures[i] = tex;
    if (i === charIndex && !charUniforms.uTexA.value) {
      setCharacter(charIndex, true);
      revealSceneTogether();   // 若模型已就绪，此时一起显现
    }
  });
}

function charSize(index) {
  const ratio = CHAR_RATIOS[index];
  const h = Math.min(BASE_HEIGHT, MAX_WIDTH / ratio);
  return { w: h * ratio, h };
}

function setCharacter(i, instant = false) {
  charIndex = (i + CHAR_RATIOS.length) % CHAR_RATIOS.length;
  charUniforms.uCharIndex.value = charIndex;   // 用于第17张夜晚降亮度
  const tex = charTextures[charIndex];
  if (!tex) return;   // 该张还没加载好
  const size = charSize(charIndex);
  if (!charUniforms.uTexA.value || instant) {
    charUniforms.uTexA.value = tex;
    charUniforms.uTexB.value = tex;
    charUniforms.uMix.value = 0;
    charMesh.scale.set(size.w, size.h, 1);
    charMesh.position.set(center.x + CHAR_OFFSET.x, GROUND_Y + size.h / 2, center.z + CHAR_OFFSET.z);
    groundShadow.scale.set(size.w * 1.05, Math.max(1.0, size.w * 0.42), 1);
    groundShadow.position.set(center.x + CHAR_OFFSET.x, GROUND_Y - 0.02, center.z + CHAR_OFFSET.z);
    charTransition = 1;
  } else {
    if (charTransition < 1) {
      charUniforms.uTexA.value = charUniforms.uTexB.value;
      charUniforms.uMix.value = 0;
    }
    fromSize = { w: charMesh.scale.x, h: charMesh.scale.y };
    toSize = size;
    charUniforms.uTexB.value = tex;
    charTransition = 0;
  }
}
// 纹理加载完成后再真正设置首张
setCharacter(0, true);

/* ---------- 萤火虫：夜里零星停在草尖上 ---------- */
function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(220,255,215,.95)');
  g.addColorStop(0.18, 'rgba(155,255,150,.7)');
  g.addColorStop(0.5, 'rgba(105,220,120,.3)');
  g.addColorStop(1, 'rgba(80,190,95,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const fireflyTex = makeGlowTexture();
const FIREFLY_COUNT = 9;
// 传给草叶 shader 的萤火虫世界坐标(x,z)与强度：xyz=(x,z,brightness)，用 vec3
const uFireflies = { value: Array.from({ length: FIREFLY_COUNT }, () => new THREE.Vector3(999, 999, 0)) };
const uFireflyStrength = { value: 0 };
const fireflies = [];
for (let i = 0; i < FIREFLY_COUNT; i++) {
  const mat = new THREE.SpriteMaterial({
    map: fireflyTex, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.AdditiveBlending, opacity: 0,
  });
  const s = new THREE.Sprite(mat);
  s.renderOrder = 2;   // 在草叶之上绘制，柔光透过草丛
  s.scale.setScalar(0.28 + Math.random() * 0.16);
  // 只在草丛内部生成萤火虫，避开草丛外缘（椭圆过滤）
  let ox, oz;
  do {
    ox = (Math.random() - 0.5) * 8.6;    // ±4.3
    oz = (Math.random() - 0.5) * 4.2;    // ±2.1
  } while ((ox * ox) / (4.3 * 4.3) + (oz * oz) / (2.1 * 2.1) > 0.78);
  s.userData = {
    ox, oz,
    y: 0.95 + Math.random() * 0.8,
    phase: Math.random() * Math.PI * 2,
  };
  fireflies.push(s);
  scene.add(s);
}

/* ---------- 载入草地模型 ---------- */
let model = null;
let mixer = null;
let modelReady = false;
// 草地与人物都就绪后，同一帧一起显现
function revealSceneTogether() {
  if (!modelReady || !charUniforms.uTexA.value) return;
  charMesh.visible = true;
  groundShadow.visible = true;
}
const loader = new GLTFLoader();

loader.load(
  './assets/grass_scene_original.png',
  (gltf) => {
    model = gltf.scene;
    scene.add(model);

    // 播放 Blender 里的原始动画（草的摇摆、落叶的飘动）
    // 用 ping-pong 来回循环，避免 20 秒末尾跳回起点时的“顿一下”；
    // timeScale 略小于 1，让单程约慢 2 秒，衔接更柔和。
    if (gltf.animations && gltf.animations.length) {
      mixer = new THREE.AnimationMixer(model);
      mixer.timeScale = 0.91;   // 20s → 约 22s，慢约 2 秒
      gltf.animations.forEach((clip) => {
        const action = mixer.clipAction(clip);
        action.setLoop(THREE.LoopPingPong, Infinity);
        action.play();
      });
    }

    const box  = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    box.getCenter(center);
    center.y = 0.35;

    const span = Math.max(size.x, size.z);
    view.tRadius = view.radius = homeRadius = clamp(span * 1.12, 10, 80);
    radiusMin = Math.max(4, span * 0.30);
    radiusMax = span * 2.6;

    model.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m) return;
        const isGround = /terrain|ground|地面/i.test(m.name);
        m.side = THREE.DoubleSide;
        m.depthWrite = true;
        if (isGround) {
          // 地面接收人物阴影；夜晚同样要压暗染冷，否则草丛暗、地面亮，边缘露出白边
          m.userData.ground = true;
          o.receiveShadow = true;
          m.onBeforeCompile = (shader) => {
            shader.uniforms.uDay = uDayUniform;
            shader.fragmentShader = 'uniform float uDay;\n' + shader.fragmentShader;
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <map_fragment>',
              `#include <map_fragment>
               float night = 1.0 - uDay;
               // 夜晚把地面（含边缘浅色像素）染成冷暗色，消除基座白边
               diffuseColor.rgb *= mix(vec3(1.0), vec3(0.30, 0.38, 0.42), night);
               float gLum = dot(diffuseColor.rgb, vec3(0.299,0.587,0.114));
               // 边缘残留的亮白像素单独再压一次
               float white = smoothstep(0.5, 0.85, gLum);
               diffuseColor.rgb *= mix(1.0, 0.45, white * night);
              `
            );
          };
          m.customProgramCacheKey = () => 'ground-night-v1';
          return;
        }
        m.onBeforeCompile = (shader) => {
          shader.uniforms.uTime = uTime;
          shader.uniforms.uWind = uWind;
          shader.uniforms.uCharPos = uCharPos;
          shader.uniforms.uMousePos = uMousePos;
          shader.uniforms.uMouseStrength = uMouseStrength;
          shader.uniforms.uDay = uDayUniform;
          shader.uniforms.uIsFlower = { value: /花|flower|bloom/i.test(m.name) ? 1 : 0 };
          shader.uniforms.uFireflies = uFireflies;
          shader.uniforms.uFireflyStrength = uFireflyStrength;
          shader.vertexShader = 'uniform float uTime;\nuniform float uWind;\nuniform vec2 uCharPos;\nuniform vec2 uMousePos;\nuniform float uMouseStrength;\nvarying float vTint;\nvarying vec2 vWorldXZ;\nvarying vec3 vWorldPos;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             vTint = fract(sin(dot(modelMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
             vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
             vWorldXZ = wp.xz;
             vWorldPos = wp;
             float h = clamp(wp.y, 0.0, 4.0);
             // 只在人物正下方极小范围压低草叶，避免脸部被草尖穿过；
             // 人物与猫之间的草保持原高度，继续随风晃动

             // 草的摇摆完全使用 Blender 原始动画，不再叠加自定义风摆
             // 鼠标拨弄：只在很小范围内，草叶朝两侧轻轻展开（自然柔和）
             vec2 toMouse = wp.xz - uMousePos;
             float dm = length(toMouse);
             float part = (1.0 - smoothstep(0.0, 1.15, dm)) * uMouseStrength;
             part = part * part * (3.0 - 2.0 * part);   // 平滑过渡，避免生硬
             vec2 away = toMouse / max(dm, 0.001);
             transformed.x += away.x * part * 0.5 * h;
             transformed.z += away.y * part * 0.5 * h;
             transformed.y *= mix(1.0, 0.82, part);
            `
          );
          shader.fragmentShader = 'uniform vec2 uMousePos;\nuniform float uMouseStrength;\nuniform float uDay;\nuniform float uIsFlower;\nuniform vec3 uFireflies[9];\nuniform float uFireflyStrength;\nvarying float vTint;\nvarying vec2 vWorldXZ;\nvarying vec3 vWorldPos;\n' + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
             vec3 rampGreen = vec3(0.72, 0.98, 0.62);
             vec3 rampWarm  = vec3(1.28, 1.16, 0.68);
             diffuseColor.rgb *= mix(rampGreen, rampWarm, vTint);
             // 提高饱和度，呈现明快的手绘（吉卜力式）色彩层次
             float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
             diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, 1.22);
             // 昼夜分层调色：黄昏暖橙 → 夜晚冷暗，花朵保持鲜亮
             float night = 1.0 - uDay;
             float dusk = 4.0 * uDay * (1.0 - uDay);
             diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.32, 0.85, 0.62), dusk * 0.75);
             // 夜晚：草保留淡淡绿色（不压成死灰），花朵更鲜亮
             float grassKeep = mix(1.0, 0.55, night);              // 草夜晚保留约一半色彩
             float flowerKeep = mix(1.0, 1.3, uIsFlower * night);  // 花朵更亮
             vec3 nightTint = mix(vec3(1.0), vec3(0.78, 1.0, 0.84), night); // 淡淡冷绿
             diffuseColor.rgb *= nightTint * grassKeep * flowerKeep;
             diffuseColor.rgb = clamp((diffuseColor.rgb - 0.26) * mix(1.12, 1.3, night) + 0.26, 0.0, 1.6);
             // 夜晚萤火虫附近的草丛被暖黄光微微照亮，显出草的颜色
             if (night > 0.01 && uFireflyStrength > 0.01) {
               vec3 flyLight = vec3(0.0);
               for (int fi = 0; fi < 9; fi++) {
                 vec3 ff = uFireflies[fi];
                 if (ff.z <= 0.001) continue;
                 // ff.x = 世界x, ff.y = 世界z, ff.z = 亮度
                 float dist = length(vWorldXZ - vec2(ff.x, ff.y));
                 // 半径约 10 厘米（0.1 世界单位）的微弱光晕
                 float falloff = 1.0 - smoothstep(0.0, 0.28, dist);
                 flyLight += vec3(1.0, 0.86, 0.45) * falloff * falloff * ff.z;
               }
               // 微光：强度很低，只在萤火虫正下方透出一点草色
               diffuseColor.rgb += flyLight * night * uFireflyStrength * 0.5;
             }
             // 鼠标经过的草丛呈低透明度（抖动丢弃像素，人物材质不受影响）
             float dm = length(vWorldXZ - uMousePos);
             float fade = (1.0 - smoothstep(0.1, 1.7, dm)) * uMouseStrength;
             float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
             if (fade > dither * 0.92) discard;
            `
          );
        };
        m.customProgramCacheKey = () => 'blender-anim-tint-v3';
      });
    });

    // 用新的「野花2」贴图替换模型里对应的材质贴图
    texLoader.load('./assets/wildflower2.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.flipY = false;   // GLB 内嵌贴图 flipY=false，外部贴图要一致，否则上下颠倒
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      let replaced = 0;
      model.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m && /野花2/.test(m.name)) {
            m.map = tex;
            m.needsUpdate = true;
            replaced++;
          }
        });
      });
      console.log('wildflower2 replaced:', replaced);
    });

    // 把会穿过人物的草对象直接挪到人物两侧（在模型层面移动，避免 shader 位移造成拉伸）
    const px = center.x + CHAR_OFFSET.x;
    const pz = center.z + CHAR_OFFSET.z;
    const geoHeight = new Map();
    model.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name.indexOf('Drift') === 0) return;               // 漂浮叶子保持原位
      if (/terrain|ground|地面/i.test(o.material && o.material.name)) return;
      // 低矮的草留在人物周围，只把高草（会穿过人物的）挪到两侧
      const g = o.geometry;
      if (!geoHeight.has(g)) {
        if (!g.boundingBox) g.computeBoundingBox();
        geoHeight.set(g, g.boundingBox.max.y - g.boundingBox.min.y);
      }
      const h = geoHeight.get(g) * o.scale.y;
      if (h < 0.95) return;

      const dx = o.position.x - px;
      const dz = o.position.z - pz;
      if (Math.abs(dx) < 2.2 && Math.abs(dz) < 2.0) {
        const side = dx >= 0 ? 1 : -1;
        o.position.x = px + side * (2.35 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.2;
        o.position.z = pz + dz + (Math.random() - 0.5) * 0.25;
      }
    });

    // center 已更新，重新摆正人物
    setCharacter(charIndex);
    modelReady = true;
    revealSceneTogether();   // 草地、人物、阴影同一帧一起显现
    hint.classList.add('show');
  },
  () => {},
  (err) => {
    console.error('GLB 加载失败：', err);
  }
);

/* 无加载画面：页面一打开就显示主站，文字动画立即开始 */
document.body.classList.add('ready');
window.dispatchEvent(new Event('ready-scene'));
hint.classList.add('show');

/* ---------- 交互 ---------- */
function markInteraction() { hint.classList.remove('show'); }

function normalizeDelta(e) {
  let d = e.deltaY;
  if (e.deltaMode === 1) d *= 16;
  else if (e.deltaMode === 2) d *= window.innerHeight;
  return clamp(d, -140, 140);
}

let lastWheelSwitch = 0;
window.addEventListener('wheel', (e) => {
  e.preventDefault();
  const d = normalizeDelta(e);
  if (e.shiftKey || e.ctrlKey || e.metaKey) {
    view.tRadius = clamp(view.tRadius * Math.exp(d * 0.0016), radiusMin, radiusMax);
  } else {
    // 草坪旋转，同时每滚动一次只切换一张人物图
    view.tAzimuth -= d * 0.0035;
    const now = performance.now();
    if (now - lastWheelSwitch > 220) {
      setCharacter(charIndex + (d > 0 ? 1 : -1));
      lastWheelSwitch = now;
    }
  }
  markInteraction();
}, { passive: false });

/* 鼠标悬停在草丛上时扒开草叶 */
const raycaster = new THREE.Raycaster();
const mouseNdc = new THREE.Vector2(2, 2);   // 初始放在屏幕外
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.55);
const mouseHit = new THREE.Vector3();
let mouseTarget = 0;
window.addEventListener('pointermove', (e) => {
  mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
}, { passive: true });
window.addEventListener('pointerleave', () => { mouseTarget = 0; });
renderer.domElement.addEventListener('pointerleave', () => { mouseTarget = 0; });

let dragging = false, lastX = 0, lastY = 0;
// 触摸轻扫切图：独立的触摸起点记录（与拖动旋转解耦）
let swipeStartX = null, swipeStartY = null, swipeStartT = 0, swiping = false;
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    swipeStartX = e.clientX; swipeStartY = e.clientY;
    swipeStartT = performance.now(); swiping = true;
  }
  if (e.button !== 0) return;
  dragging = true;
  lastX = e.clientX; lastY = e.clientY;
  renderer.domElement.setPointerCapture(e.pointerId);
  document.body.classList.add('grabbing');
  markInteraction();
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  // 只允许左右旋转，不做上下俯仰
  view.tAzimuth -= dx * 0.006;
});
renderer.domElement.addEventListener('pointerup', (e) => {
  // 手机端快速横向轻扫 → 切换人物（弥补没有滚轮）
  if (e.pointerType === 'touch' && swiping && swipeStartX !== null) {
    const dx = e.clientX - swipeStartX;
    const dy = e.clientY - swipeStartY;
    const dt = performance.now() - swipeStartT;
    // 横向为主、纵向很小、距离足够、时间不太长 → 判定为轻扫
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5 && dt < 800) {
      setCharacter(charIndex + (dx < 0 ? 1 : -1));
      typeClack(0.9 + Math.random() * 0.3);
    }
  }
  swipeStartX = null; swiping = false;
});
window.addEventListener('pointerup', () => {
  dragging = false;
  document.body.classList.remove('grabbing');
});

let pinchStart = 0, pinchRadius = 0;
renderer.domElement.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) {
    pinchStart = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    pinchRadius = view.tRadius;
  }
}, { passive: true });
renderer.domElement.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && pinchStart > 0) {
    e.preventDefault();
    const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    view.tRadius = clamp(pinchRadius * pinchStart / Math.max(dist, 1), radiusMin, radiusMax);
    markInteraction();
  }
}, { passive: false });

/* ---------- 控件 ---------- */
document.getElementById('zoom-in').addEventListener('click', () => {
  view.tRadius = clamp(view.tRadius * 0.82, radiusMin, radiusMax); markInteraction();
});
document.getElementById('zoom-out').addEventListener('click', () => {
  view.tRadius = clamp(view.tRadius * 1.22, radiusMin, radiusMax); markInteraction();
});
document.getElementById('reset').addEventListener('click', () => {
  view.tAzimuth = 0.18; view.tPolar = 1.40; view.tRadius = homeRadius;
  lastSwitchAz = 0.18;
  setCharacter(0);   // 复位回第 1 张人物
  markInteraction();
});
document.getElementById('turn-left').addEventListener('click', () => {
  view.tAzimuth += 0.5; markInteraction();
});
document.getElementById('turn-right').addEventListener('click', () => {
  view.tAzimuth -= 0.5; markInteraction();
});
[1, 2, 3].forEach(i => { const im = new Image(); im.src = `./assets/chars/char_${String(i).padStart(2,'0')}.png`; });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.__grass = { view, camera, scene, THREE, charMesh, uMouseStrength, uMousePos, setCharacter, get charIndex() { return charIndex; }, get charTransition() { return charTransition; }, get model() { return model; } };

/* ---------- 旋转时自动切换人物 ---------- */
let lastSwitchAz = view.azimuth;
const SWITCH_STEP = 0.55;   // 每转过约 31° 切换一张

/* ---------- 主循环 ---------- */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  uTime.value = t;
  if (mixer) mixer.update(dt);   // Blender 原始动画：草的摇摆与落叶飘动

  // 昼夜过渡（经过黄昏），3 秒平滑，控制天空分层、曝光、光照与草色调
  if (dayAnimStart > 0) {
    const p = (performance.now() - dayAnimStart) / DAY_DURATION;
    dayValue = dayFrom + (dayTarget - dayFrom) * smoothstep01(p);
    if (p >= 1) { dayValue = dayTarget; dayAnimStart = 0; }
  }
  const night = 1 - dayValue;
  const dusk = 4 * dayValue * (1 - dayValue);
  skyNight.style.opacity = night.toFixed(3);
  skyDusk.style.opacity = (dusk * 0.9).toFixed(3);
  uDayUniform.value = dayValue;
  charUniforms.uDay.value = dayValue;
  renderer.toneMappingExposure = 0.92 - night * 0.30;   // 白天稍降曝光，避免过亮
  sun.color.copy(sunDay).lerp(sunNight, night);
  sun.intensity = 2.4 - night * 1.3;
  ambient.intensity = 0.5 - night * 0.3;
  hemi.intensity = 0.85 - night * 0.5;
  fill.intensity = 1.1 - night * 0.78;
  rim.intensity = 1.2 - night * 0.75;
  warmGlow.intensity = 1.1 * night;

  // 萤火虫：夜里出现，停在草尖上轻微明灭；并把位置/亮度传给草叶 shader 做局部照亮
  uFireflyStrength.value = night;
  for (let i = 0; i < fireflies.length; i++) {
    const f = fireflies[i];
    const d = f.userData;
    f.position.set(
      center.x + d.ox + Math.sin(t * 0.25 + d.phase) * 0.06,
      d.y + Math.sin(t * 0.8 + d.phase) * 0.07,
      center.z + d.oz + Math.cos(t * 0.2 + d.phase) * 0.06
    );
    const bright = Math.max(0, Math.sin(t * 1.6 + d.phase));
    f.material.opacity = night * 0.72 * (0.4 + 0.6 * bright);
    // ff.x=世界x, ff.y=世界z, ff.z=亮度
    uFireflies.value[i].set(f.position.x, f.position.z, bright);
  }

  // 更直接的响应（锁定式跟手），保留极轻微缓动
  view.azimuth += (view.tAzimuth - view.azimuth) * 0.24;
  view.polar   += (view.tPolar   - view.polar)   * 0.24;
  view.radius  += (view.tRadius  - view.radius)  * 0.24;

  // 人物图片只由滚轮按编号严格逐张切换

  const sp = Math.sin(view.polar);
  camera.position.set(
    center.x + view.radius * sp * Math.sin(view.azimuth),
    center.y + view.radius * Math.cos(view.polar),
    center.z + view.radius * sp * Math.cos(view.azimuth)
  );
  // 人物处于旋转中心；视线略高于人物，使人物落在画面中部
  camera.lookAt(center.x, charMesh.position.y + 0.75, center.z);

  // 人物是竖直的插画，绕 Y 轴始终正面朝向相机
  charMesh.rotation.y = view.azimuth;

  // 图片切换的平滑过渡：纹理交叉溶解 + 尺寸渐变
  if (charTransition < 1) {
    charTransition = Math.min(1, charTransition + dt / 0.55);
    const e = charTransition * charTransition * (3 - 2 * charTransition);
    charUniforms.uMix.value = e;
    const w = fromSize.w + (toSize.w - fromSize.w) * e;
    const h = fromSize.h + (toSize.h - fromSize.h) * e;
    charMesh.scale.set(w, h, 1);
    charMesh.position.y = GROUND_Y + h / 2;
    groundShadow.scale.set(w * 1.05, Math.max(1.0, w * 0.42), 1);
    if (charTransition >= 1) {
      charUniforms.uTexA.value = charUniforms.uTexB.value;
      charUniforms.uMix.value = 0;
    }
  }
  // 告诉草叶 shader 人物所在位置（人物固定在场景里，旋转时随之产生透视变化）
  uCharPos.value.set(charMesh.position.x, charMesh.position.z);

  // 把鼠标位置投影到地面，判断是否在草丛范围内并更新扒开强度
  raycaster.setFromCamera(mouseNdc, camera);
  const hit = raycaster.ray.intersectPlane(groundPlane, mouseHit);
  const overGrass = hit
    && Math.abs(mouseHit.x - center.x) < 8.5
    && Math.abs(mouseHit.z - center.z) < 5.5;
  if (overGrass) {
    uMousePos.value.set(mouseHit.x, mouseHit.z);
    mouseTarget = dragging ? 0 : 1;   // 拖动旋转时不扒草
  } else {
    mouseTarget = 0;
  }
  uMouseStrength.value += (mouseTarget - uMouseStrength.value) * 0.18;

  // 底部进度条（与 theboringblog.ai 一致）
  const progress = ((view.azimuth % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
  trackThumb.style.left = `${progress * 100}%`;
  trackSeg.style.width = `${progress * 100}%`;

  renderer.render(scene, camera);
}
animate();
