/* Средняя школа № 223 г. Минска — интерактив современной темы */
(function () {
  'use strict';

  const root = document.documentElement.getAttribute('data-root') || './';
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  /* ---------- Тема и размер шрифта ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('sch223-theme', theme); } catch (e) {}
    const btn = $('[data-theme-toggle]');
    if (btn) btn.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
  }
  let savedTheme = null;
  try { savedTheme = localStorage.getItem('sch223-theme'); } catch (e) {}
  if (!savedTheme) {
    savedTheme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  applyTheme(savedTheme);
  const themeBtn = $('[data-theme-toggle]');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });
  }

  const FONT_STEPS = [0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2, 1.3];
  let fontIdx = 2;
  try {
    const f = parseFloat(localStorage.getItem('sch223-font'));
    const found = FONT_STEPS.findIndex(v => Math.abs(v - f) < 0.001);
    if (found >= 0) fontIdx = found;
  } catch (e) {}
  function applyFont() {
    document.documentElement.style.setProperty('--font-scale', String(FONT_STEPS[fontIdx]));
    try { localStorage.setItem('sch223-font', String(FONT_STEPS[fontIdx])); } catch (e) {}
  }
  applyFont();
  $$('[data-font]').forEach(btn => {
    btn.addEventListener('click', () => {
      const act = btn.getAttribute('data-font');
      if (act === 'inc') fontIdx = Math.min(FONT_STEPS.length - 1, fontIdx + 1);
      else if (act === 'dec') fontIdx = Math.max(0, fontIdx - 1);
      else fontIdx = 2;
      applyFont();
    });
  });

  /* ---------- Шапка, меню, кнопка вверх ---------- */
  const header = $('#site-header');
  const toTop = $('.to-top');
  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle('is-stuck', y > 8);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = $('#nav-burger');
  const nav = $('#site-nav');
  function setNav(open) {
    if (!nav || !burger) return;
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open && window.innerWidth <= 1060 ? 'hidden' : '';
  }
  if (burger && nav) {
    burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => {
      const toggle = e.target.closest('.sub-toggle');
      if (toggle) {
        e.preventDefault();
        const li = toggle.closest('.has-children');
        if (li) li.classList.toggle('open');
        return;
      }
      const link = e.target.closest('a');
      if (link && window.innerWidth <= 1060) setNav(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setNav(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 1060) setNav(false); });
  }

  if (toTop) {
    toTop.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Hero-слайдер ---------- */
  const slider = $('.hero-slider');
  if (slider) {
    const slides = $$('.hero-slide', slider);
    const dotsWrap = $('.hero-dots', slider);
    let idx = Math.max(0, slides.findIndex(s => s.classList.contains('is-active')));
    let timer = null;
    let paused = false;
    const dots = [];
    if (dotsWrap) {
      slides.forEach((s, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Слайд ' + (i + 1));
        b.addEventListener('click', () => { go(i); restart(); });
        dotsWrap.appendChild(b);
        dots.push(b);
      });
    }
    function render() {
      slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
    }
    function go(i) { idx = (i + slides.length) % slides.length; render(); }
    function start() { stop(); if (slides.length > 1) timer = setInterval(() => { if (!paused && !document.hidden) go(idx + 1); }, 6000); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }
    slider.addEventListener('mouseenter', () => { paused = true; });
    slider.addEventListener('mouseleave', () => { paused = false; });
    slider.addEventListener('focusin', () => { paused = true; });
    slider.addEventListener('focusout', () => { paused = false; });
    const prev = $('.hero-arrow.prev', slider);
    const next = $('.hero-arrow.next', slider);
    if (prev) prev.addEventListener('click', () => { go(idx - 1); restart(); });
    if (next) next.addEventListener('click', () => { go(idx + 1); restart(); });
    slider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { go(idx - 1); restart(); }
      if (e.key === 'ArrowRight') { go(idx + 1); restart(); }
    });
    let startX = null;
    slider.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 45) { go(idx + (dx < 0 ? 1 : -1)); restart(); }
      startX = null;
    }, { passive: true });
    render();
    start();
  }

  /* ---------- Вкладки новостей на главной ---------- */
  $$('.news-tabs').forEach(tabs => {
    const buttons = $$('.news-tab', tabs);
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');
        buttons.forEach(b => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        $$('.tab-panel').forEach(p => p.classList.toggle('is-active', p.id === 'tab-' + target));
      });
    });
  });

  /* ---------- Показать все объявления ---------- */
  const annMore = $('[data-ann-more]');
  if (annMore) {
    annMore.addEventListener('click', () => {
      const grid = $('#ann-grid');
      if (!grid) return;
      const open = grid.classList.toggle('show-all');
      annMore.textContent = open ? 'Свернуть объявления' : 'Показать все объявления';
      annMore.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- Спойлеры в материалах ---------- */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.show-hide');
    if (!btn) return;
    const box = btn.closest('.entry_spoiler') || btn.closest('.entry') || btn.parentElement;
    if (!box) return;
    const panel = box.querySelector('.spoiler-panel') || box.querySelector('.post.spoiler');
    if (!panel) return;
    e.preventDefault();
    const willShow = panel.hasAttribute('hidden');
    if (willShow) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
    box.querySelectorAll('.show-hide').forEach(el => { el.textContent = willShow ? 'Свернуть' : 'Раскрыть'; });
  });

  // Keyboard activation for spoiler buttons
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const btn = e.target.closest && e.target.closest('.show-hide');
    if (!btn) return;
    e.preventDefault();
    btn.click();
  });

  /* ---------- Копировать ссылку ---------- */
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const label = btn.querySelector('span') || btn;
      const old = label.textContent;
      try {
        await navigator.clipboard.writeText(location.href);
        label.textContent = 'Ссылка скопирована';
      } catch (e) {
        label.textContent = 'Скопируйте адрес из строки браузера';
      }
      setTimeout(() => { label.textContent = old; }, 1800);
    });
  });

  /* ---------- Кнопка «Открыть поиск» на странице поиска ---------- */
  $$('[data-focus-search]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = $('#site-search');
      if (input) { input.scrollIntoView({ block: 'center', behavior: 'smooth' }); input.focus(); }
    });
  });

  /* ---------- Поиск по сайту ---------- */
  const searchInput = $('#site-search');
  const searchResults = $('#search-results');
  if (searchInput && searchResults) {
    const data = Array.isArray(window.SEARCH_DATA) ? window.SEARCH_DATA : [];
    const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const hay = data.map(it => ({ it, t: norm(it.t), x: norm(it.x) }));
    let active = -1;
    let shown = [];
    let tmr = null;

    function mark(text, terms) {
      let out = esc(text);
      terms.forEach(term => {
        if (!term) return;
        const re = new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
        out = out.replace(re, '<mark>$1</mark>');
      });
      return out;
    }

    function snippet(text, terms) {
      const low = norm(text);
      let pos = -1;
      for (const t of terms) { const p = low.indexOf(t); if (p >= 0 && (pos < 0 || p < pos)) pos = p; }
      if (pos < 0) pos = 0;
      const start = Math.max(0, pos - 55);
      let s = text.slice(start, start + 175);
      if (start > 0) s = '…' + s;
      return s;
    }

    function run() {
      const q = norm(searchInput.value);
      active = -1;
      if (q.length < 2) { searchResults.hidden = true; searchResults.innerHTML = ''; return; }
      const terms = q.split(' ').filter(Boolean);
      const scored = [];
      for (const row of hay) {
        let score = 0;
        let ok = true;
        for (const term of terms) {
          const inT = row.t.indexOf(term);
          const inX = row.x.indexOf(term);
          if (inT < 0 && inX < 0) { ok = false; break; }
          if (inT === 0) score += 40; else if (inT > 0) score += 18;
          if (inX >= 0) score += 2;
        }
        if (!ok) continue;
        if (row.t === q) score += 50;
        scored.push({ row, score });
      }
      scored.sort((a, b) => b.score - a.score);
      shown = scored.slice(0, 12).map(s => s.row.it);
      if (!shown.length) {
        searchResults.innerHTML = '<div class="sr-empty">Ничего не найдено. Попробуйте другой запрос.</div>';
      } else {
        searchResults.innerHTML = shown.map((it, i) =>
          `<a href="${root}${esc(it.u)}" data-i="${i}">
            <div class="sr-title">${mark(it.t, terms)}</div>
            <div class="sr-snippet">${mark(snippet(it.x, terms), terms)}</div>
          </a>`).join('');
      }
      searchResults.hidden = false;
    }

    searchInput.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(run, 110); });
    searchInput.addEventListener('focus', () => { if (searchInput.value.trim().length >= 2) run(); });
    searchInput.addEventListener('keydown', (e) => {
      const links = $$('a', searchResults);
      if (e.key === 'Escape') { searchResults.hidden = true; searchInput.blur(); return; }
      if (!links.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % links.length; links[active].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + links.length) % links.length; links[active].focus(); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); links[active].click(); }
    });
    searchResults.addEventListener('keydown', (e) => {
      const links = $$('a', searchResults);
      const cur = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); const n = links[(cur + 1) % links.length]; if (n) n.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); const n = links[(cur - 1 + links.length) % links.length]; if (n) n.focus(); else searchInput.focus(); }
      else if (e.key === 'Escape') { searchResults.hidden = true; searchInput.focus(); }
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-box')) searchResults.hidden = true;
    });
  }
})();
