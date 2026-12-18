/* Средняя школа № 223 г. Минска — интерактив современной темы */
(function () {
  'use strict';

  // JS is alive: slide layering styles are scoped under .js so without JS the first slide stays visible
  document.documentElement.classList.add('js');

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
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.style.overflow = open && window.innerWidth <= 1060 ? 'hidden' : '';
  }
  if (burger && nav) {
    burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => {
      const toggle = e.target.closest('.sub-toggle');
      if (toggle) {
        e.preventDefault();
        const li = toggle.closest('.has-children');
        if (li) {
          const open = li.classList.toggle('open');
          toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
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

  /* ---------- Hero-слайдер: пауза, reduced motion, клавиатура, свайп ---------- */
  const slider = $('.hero-slider');
  if (slider) {
    const slides = $$('.hero-slide', slider);
    const dotsWrap = $('.hero-dots', slider);
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let idx = Math.max(0, slides.findIndex(s => s.classList.contains('is-active')));
    let timer = null;
    let hoverPaused = false;
    let userPaused = !!reduceMotion;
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
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === idx);
        d.setAttribute('aria-current', i === idx ? 'true' : 'false');
      });
    }
    function go(i) { idx = (i + slides.length) % slides.length; render(); }
    function start() {
      stop();
      if (slides.length > 1 && !userPaused) {
        timer = setInterval(() => { if (!hoverPaused && !document.hidden) go(idx + 1); }, 6000);
      }
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }
    const toggle = $('.hero-toggle', slider);
    function syncToggle() {
      if (!toggle) return;
      toggle.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      toggle.setAttribute('aria-label', userPaused ? 'Запустить слайд-шоу' : 'Остановить слайд-шоу');
    }
    if (toggle) {
      toggle.addEventListener('click', () => { userPaused = !userPaused; syncToggle(); restart(); });
    }
    syncToggle();

    slider.addEventListener('mouseenter', () => { hoverPaused = true; });
    slider.addEventListener('mouseleave', () => { hoverPaused = false; });
    slider.addEventListener('focusin', () => { hoverPaused = true; });
    slider.addEventListener('focusout', () => { hoverPaused = false; });
    const prev = $('.hero-arrow.prev', slider);
    const next = $('.hero-arrow.next', slider);
    if (prev) prev.addEventListener('click', () => { go(idx - 1); restart(); });
    if (next) next.addEventListener('click', () => { go(idx + 1); restart(); });
    slider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); restart(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); restart(); }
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
    function select(btn) {
      const target = btn.getAttribute('data-tab');
      buttons.forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      $$('.tab-panel').forEach(p => p.classList.toggle('is-active', p.id === 'tab-' + target));
    }
    buttons.forEach((btn, i) => {
      btn.tabIndex = btn.classList.contains('is-active') ? 0 : -1;
      btn.addEventListener('click', () => select(btn));
      btn.addEventListener('keydown', (e) => {
        let j = -1;
        if (e.key === 'ArrowRight') j = (i + 1) % buttons.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + buttons.length) % buttons.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = buttons.length - 1;
        if (j >= 0) { e.preventDefault(); buttons[j].focus(); select(buttons[j]); }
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
  function toggleSpoiler(btn) {
    const box = btn.closest('.entry_spoiler') || btn.closest('.entry') || btn.parentElement;
    if (!box) return false;
    const panel = box.querySelector('.spoiler-panel') || box.querySelector('.post.spoiler');
    if (!panel) return false;
    const willShow = panel.hasAttribute('hidden');
    if (willShow) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
    btn.setAttribute('aria-expanded', willShow ? 'true' : 'false');
    box.querySelectorAll('.show-hide').forEach(el => { el.textContent = willShow ? 'Свернуть' : 'Раскрыть'; });
    return true;
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.show-hide');
    if (!btn) return;
    e.preventDefault();
    toggleSpoiler(btn);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const btn = e.target.closest && e.target.closest('.show-hide');
    if (!btn) return;
    e.preventDefault();
    toggleSpoiler(btn);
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

  /* ---------- Поиск по сайту (индекс грузится лениво, только когда нужен) ---------- */
  const searchInput = $('#site-search');
  const searchResults = $('#search-results');
  if (searchInput && searchResults) {
    const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    let hay = null;
    let loading = false;
    let loadError = false;
    let pending = [];
    let active = -1;
    let tmr = null;

    function buildHay() {
      const data = Array.isArray(window.SEARCH_DATA) ? window.SEARCH_DATA : [];
      hay = data.map(it => ({ it, t: norm(it.t), x: norm(it.x) }));
    }
    function loadSearch(cb) {
      if (hay) { if (cb) cb(); return; }
      if (cb) pending.push(cb);
      if (loading) return;
      loading = true;
      const s = document.createElement('script');
      s.src = root + 'assets/js/search-data.js';
      s.async = true;
      s.onload = () => {
        loading = false; loadError = false; buildHay();
        const cbs = pending.splice(0);
        cbs.forEach(fn => { try { fn && fn(); } catch (e) {} });
      };
      s.onerror = () => {
        loading = false; loadError = true; pending = [];
        searchResults.innerHTML = '<div class="sr-empty">Не удалось загрузить поиск. Проверьте соединение и обновите страницу.</div>';
        searchResults.hidden = false;
      };
      document.head.appendChild(s);
    }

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
      if (loadError) return;
      if (!hay) { loadSearch(run); return; }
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
      const shown = scored.slice(0, 12).map(s => s.row.it);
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

    searchInput.addEventListener('input', () => {
      clearTimeout(tmr);
      tmr = setTimeout(run, 110);
      if (!hay && !loading && searchInput.value.trim().length >= 2) loadSearch(() => {});
    });
    searchInput.addEventListener('focus', () => {
      loadSearch(() => { if (searchInput.value.trim().length >= 2) run(); });
    });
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
