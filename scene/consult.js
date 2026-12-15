/* 右上角弹窗：与 theboringblog.ai 订阅卡片相同结构（kicker / 标题 / 描述 / 邮箱输入 / 按钮 / 脚注） */
import { t, applyI18n } from './i18n.js';

const TEXT = {
  zh: {
    kicker: '咨询',
    title: '有想法，随时聊聊。',
    desc: '',
    placeholder: '欢迎留言给我 · leechuihui2025@gmail.com',
    join: '复制邮箱',
    foot: '不用订阅，不追踪，只谈值得谈的事。',
  },
  en: {
    kicker: 'THE LETTER',
    title: 'One letter a month,\nor near enough.',
    desc: '',
    placeholder: 'leechuihui2025@gmail.com',
    join: 'Copy',
    foot: 'No newsletter. No tracking. Just the good stuff.',
  }
};

const EMAIL = 'leechuihui2025@gmail.com';
let card = null;

function buildCard() {
  card = document.createElement('div');
  card.className = 'consult-pop';
  card.setAttribute('role', 'dialog');
  card.innerHTML = `
    <div class="consult-pop-kicker" data-c="kicker"></div>
    <div class="consult-pop-title" data-c="title"></div>
    <p class="consult-pop-desc" data-c="desc"></p>
    <div class="consult-pop-actions">
      <input class="consult-pop-input" type="text" readonly data-c-value="placeholder" />
      <button class="consult-pop-join" type="button" data-c="join"></button>
    </div>
    <div class="consult-pop-foot" data-c="foot"></div>
  `;
  document.body.appendChild(card);

  const input = card.querySelector('.consult-pop-input');
  const join = card.querySelector('.consult-pop-join');
  // 点击按钮：复制邮箱地址到剪贴板
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = EMAIL; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      ta.remove();
    }
    const lang = getLang();
    const original = TEXT[lang].join;
    join.textContent = lang === 'zh' ? '已复制 ✓' : 'Copied ✓';
    setTimeout(() => { join.textContent = original; }, 1600);
  };
  join.addEventListener('click', copyEmail);
  input.addEventListener('click', copyEmail);   // 点击输入框也复制
}

function fill() {
  if (!card) return;
  const lang = getLang();
  const d = TEXT[lang];
  card.querySelectorAll('[data-c]').forEach(el => { el.textContent = d[el.getAttribute('data-c')]; });
  card.querySelector('.consult-pop-input').value = d.placeholder;
}

function getLang() { return document.documentElement.lang.startsWith('zh') ? 'zh' : 'en'; }

export function mountConsult() {
  document.querySelectorAll('.subscribe').forEach(btn => {
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      // 点击邮箱图标：长方形左缩、圆形右缩的回弹动画
      const mail = btn.querySelector('.subscribe-mail');
      if (mail && (e.target === mail || mail.contains(e.target))) {
        btn.classList.remove('ink-click');
        void btn.offsetWidth;
        btn.classList.add('ink-click');
        setTimeout(() => btn.classList.remove('ink-click'), 450);
      }
      if (!card) buildCard();
      fill();
      const open = card.classList.contains('show');
      if (open) { close(); return; }
      const r = btn.getBoundingClientRect();
      card.style.top = `${r.bottom + 12}px`;
      card.style.left = `${Math.max(12, Math.min(r.right - 360, window.innerWidth - 372))}px`;
      card.classList.add('show');
      btn.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(() => card.classList.add('in'));
    });
  });

  document.addEventListener('click', (e) => {
    if (card && card.classList.contains('show') && !card.contains(e.target) && !e.target.closest('.subscribe')) close();
  });
  window.addEventListener('resize', () => { if (card && card.classList.contains('show')) close(); });
  window.addEventListener('langchange', fill);
}

function close() {
  if (!card) return;
  card.classList.remove('in');
  setTimeout(() => card.classList.remove('show'), 200);
  document.querySelectorAll('.subscribe').forEach(b => b.setAttribute('aria-expanded', 'false'));
}
