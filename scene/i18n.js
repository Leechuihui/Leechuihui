/* 全站语言引擎：中文 / 英文，localStorage 持久化 */

export const LANGS = ['zh', 'en'];
const KEY = 'qc-lang';

export function getLang() {
  const v = localStorage.getItem(KEY);
  return LANGS.includes(v) ? v : 'zh';
}
export function setLang(lang) {
  localStorage.setItem(KEY, LANGS.includes(lang) ? lang : 'zh');
  window.dispatchEvent(new Event('langchange'));
}

/* 界面文案 */
const UI = {
  zh: {
    'nav.home': '主页',
    'nav.posts': '文章',
    'nav.consult': '咨询',
    'hero.subtitle': 'Architecture, system，AI，and quiet corner for old days .',
    'hero.read': '阅读博客',
    'drag.turn': '拖动旋转',
    'loading.text': '正在种草…',
    'sun.down': '把太阳落下',
    'sun.up': '把太阳升起',
    'really': 'really',
    'posts.back': '安静的角落',
    'posts.eyebrow': '全部文章 · 由旧到新',
    'posts.title': '文章',
    'posts.count': '10 篇文章，持续更新。',
    'posts.sound': '声音 开',
    'posts.soundoff': '声音 关',
    'posts.latest': '最新',
    'posts.entries': '篇',
    'posts.min': '分钟',
    'article.allposts': '所有文章',
    'article.by': '作者',
    'article.scroll': '向下滚动',
    'consult.title': '咨询',
    'consult.body': '请发邮件至',
    'lang.label': '语言'
  },
  en: {
    'nav.home': 'Home',
    'nav.posts': 'Posts',
    'nav.consult': 'Consult',
    'hero.subtitle': 'Architecture, system, AI, and a quiet corner for old days.',
    'hero.read': 'Read the blog',
    'drag.turn': 'Drag to turn',
    'loading.text': 'Planting the grass…',
    'sun.down': 'Put the sun down',
    'sun.up': 'Bring the sun back up',
    'really': 'really',
    'posts.back': 'The Quiet Corner',
    'posts.eyebrow': 'EVERYTHING, OLDEST LAST',
    'posts.title': 'Posts',
    'posts.count': '10 articles, and counting.',
    'posts.sound': 'Sound on',
    'posts.soundoff': 'Sound off',
    'posts.latest': 'Latest',
    'posts.entries': 'entries',
    'posts.min': 'min',
    'article.allposts': 'All posts',
    'article.by': 'By',
    'article.scroll': 'SCROLL',
    'consult.title': 'Consult',
    'consult.body': 'Please email',
    'lang.label': 'Language'
  }
};

export function t(key, lang = getLang()) {
  return (UI[lang] && UI[lang][key]) || UI.en[key] || key;
}

export function applyI18n(root = document) {
  const lang = getLang();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  root.querySelectorAll('[data-i18n]').forEach(el => {
    const val = t(el.getAttribute('data-i18n'), lang);
    if (el.hasAttribute('data-i18n-attr')) {
      el.setAttribute(el.getAttribute('data-i18n-attr'), val);
    } else {
      el.textContent = val;
    }
  });
  root.querySelectorAll('[data-i18n-title]').forEach(el => {
    el.title = t(el.getAttribute('data-i18n-title'), lang);
  });
  window.dispatchEvent(new CustomEvent('i18n-applied', { detail: { lang } }));
}

/* 在页面注入语言切换按钮 */
export function mountLangSwitch(container) {
  if (!container) return;
  let btn = container.querySelector('.lang-switch');
  if (!btn) {
    btn = document.createElement('button');
    btn.className = 'lang-switch';
    container.appendChild(btn);
  }
  const render = () => {
    btn.textContent = getLang() === 'zh' ? 'CN' : 'EN';   // 中文态显示 CN，英文态显示 EN
    btn.title = getLang() === 'zh' ? 'Switch to English' : '切换到中文';
  };
  render();
  btn.addEventListener('click', () => setLang(getLang() === 'zh' ? 'en' : 'zh'));
  window.addEventListener('langchange', render);
}
