/* 左上角花朵菜单：点击弹出叮声 + 两个跳转选项（带图标）
   连续点花 5 次触发「铃儿响叮当」，5 秒内继续点则循环播放，超过 5 秒停止 */
import { ding, playJingle } from './audio.js';

const ITEMS = [
  { label: 'ARCHITECTES', href: 'https://bgcbuilding.com', icon: './assets/temple.svg' },
  { label: 'Cybernotes', href: 'https://blog.bgcbuilding.com/minion-cyber-blog', icon: './assets/minion-kevin.png' },
];

let menu = null;
// 连续点击状态
let clickCount = 0;
let lastClickTime = 0;
let jingleUntil = 0;   // jingle 活跃截止时间（时间戳）
const WINDOW = 5000;   // 5 秒窗口

function build() {
  menu = document.createElement('div');
  menu.className = 'flower-menu';
  menu.innerHTML = `<div class="flower-menu-card">
    ${ITEMS.map((it) => `<a class="flower-menu-item ${it.icon.includes('temple') ? 'menu-architectes' : 'menu-cybernotes'}" href="${it.href}" target="_blank" rel="noopener">
      <img class="flower-menu-icon" src="${it.icon}" alt="" />
      <span class="flower-menu-label">${it.label}</span>
    </a>`).join('')}
  </div>`;
  document.body.appendChild(menu);
  document.addEventListener('click', (e) => {
    if (menu && menu.classList.contains('show') && !menu.contains(e.target) && !e.target.closest('.brand-mark')) {
      menu.classList.remove('show');
    }
  });
}

function onFlowerClick() {
  const now = Date.now();
  // 超过 5 秒没点：重置计数与 jingle 状态
  if (now - lastClickTime > WINDOW) {
    clickCount = 0;
    jingleUntil = 0;
  }
  lastClickTime = now;
  clickCount++;

  // 小于 5 次：普通叮声 + 弹菜单
  if (clickCount < 5) {
    ding();
    if (!menu) build();
    menu.classList.toggle('show');
    return;
  }

  // 达到/超过 5 次：播放铃儿响叮当
  playJingle();
  jingleUntil = now + WINDOW;   // 5 秒活跃窗口
  // 窗口内保持菜单打开
  if (!menu) build();
  menu.classList.add('show');
}

// 超过 5 秒无点击：确保 jingle 不再循环（Web Audio 自然结束，这里只清状态）
setInterval(() => {
  if (jingleUntil && Date.now() > jingleUntil) {
    jingleUntil = 0;
    clickCount = 0;
  }
}, 1000);

export function mountFlowerMenu() {
  const btn = document.querySelector('.brand-mark');
  if (!btn) return;
  btn.style.cursor = 'pointer';
  btn.setAttribute('role', 'button');
  btn.setAttribute('tabindex', '0');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    onFlowerClick();
  });
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
  });
}
