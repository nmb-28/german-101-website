/* =========================================================
   main.js – Ladebildschirm, Schritt-Leiste, Seiten-Fenster
   ========================================================= */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const steps = [...document.querySelectorAll('.step')];
  const N = steps.length;
  const recipe = document.getElementById('rezept');
  const header = document.querySelector('.site-header');
  const rail = document.querySelector('.rail');
  const stations = [...rail.querySelectorAll('.station')];
  const railNum = rail.querySelector('.rail-num');
  const railName = rail.querySelector('.rail-name');
  const bakedCount = document.getElementById('baked-count');
  const done = new Set();

  /* ---------- Seiten aus den <template>s ---------- */
  const pages = new Map();
  document.querySelectorAll('template[data-page]').forEach((tpl) => {
    const n = Number(tpl.dataset.page);
    pages.set(n, { n, tpl, title: tpl.dataset.title, teaser: tpl.dataset.teaser, crumb: tpl.dataset.crumb });
  });
  const PAGE_COUNT = pages.size;

  // Karten mit Titel/Teaser (und später Foto) füllen
  document.querySelectorAll('[data-card]').forEach((card) => {
    const p = pages.get(Number(card.dataset.card));
    if (!p) return;
    const t = card.querySelector('.card-title');
    const s = card.querySelector('.card-teaser');
    if (t) t.textContent = p.title;
    if (s) s.textContent = p.teaser;
    const thumb = card.querySelector('.card-thumb');
    const img = p.tpl.content.querySelector('img');
    if (thumb && img) {
      thumb.replaceChildren(Object.assign(document.createElement('img'), { src: img.getAttribute('src'), alt: '' }));
      thumb.classList.add('has-img');
    }
  });

  /* ---------- Ladebildschirm ---------- */
  const loader = document.querySelector('.loader');
  if (loader) {
    if (reduce) {
      loader.remove();
    } else {
      const num = document.getElementById('loader-num');
      const start = performance.now();
      const DUR = 1100;
      const tick = (t) => {
        const k = Math.min(1, (t - start) / DUR);
        num.textContent = Math.round((1 - Math.pow(1 - k, 2)) * 100);
        if (k < 1) requestAnimationFrame(tick);
        else {
          loader.classList.add('is-done');
          setTimeout(() => loader.remove(), 600);
        }
      };
      requestAnimationFrame(tick);
    }
  }

  /* ---------- Schritt-Leiste: die Pfannkuchen-"Kugel" ---------- */
  const smooth = (f) => f * f * (3 - 2 * f); // langsam an den Stationen, schneller dazwischen
  let activeIndex = -1;
  let ticking = false;

  function updateRail() {
    ticking = false;
    const vh = window.innerHeight;
    const mid = vh / 2;

    header.classList.toggle('is-scrolled', window.scrollY > 8);

    const rr = recipe.getBoundingClientRect();
    rail.classList.toggle('is-visible', rr.top < vh * 0.55 && rr.bottom > vh * 0.45);

    const centers = steps.map((s) => {
      const r = s.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    let pos;
    if (mid <= centers[0]) pos = 0;
    else if (mid >= centers[N - 1]) pos = N - 1;
    else {
      for (let i = 0; i < N - 1; i++) {
        if (mid >= centers[i] && mid < centers[i + 1]) {
          pos = i + smooth((mid - centers[i]) / (centers[i + 1] - centers[i]));
          break;
        }
      }
    }
    rail.style.setProperty('--p', (pos / (N - 1)).toFixed(4));

    const idx = Math.round(pos);
    if (idx !== activeIndex) {
      activeIndex = idx;
      stations.forEach((st, i) => {
        st.classList.toggle('is-active', i === idx);
        if (i === idx) st.setAttribute('aria-current', 'step');
        else st.removeAttribute('aria-current');
      });
      railNum.textContent = String(idx + 1).padStart(2, '0');
      railName.textContent = stations[idx].dataset.name;
    }
  }
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateRail);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  updateRail();

  /* ---------- Einblenden beim Scrollen ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in-view');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.25 });
    steps.forEach((s) => io.observe(s));
  } else {
    steps.forEach((s) => s.classList.add('in-view'));
  }

  /* ---------- Seiten-Fenster ---------- */
  const dlg = document.getElementById('page-dialog');
  const content = document.getElementById('dlg-content');
  const crumb = document.getElementById('dlg-crumb');
  const dlgBody = dlg.querySelector('.dlg-body');
  const tabs = [...dlg.querySelectorAll('[data-goto]')];
  const btnPrev = dlg.querySelector('[data-dlg="prev"]');
  const btnNext = dlg.querySelector('[data-dlg="next"]');
  const btnBake = dlg.querySelector('[data-dlg="bake"]');
  let current = 1;
  let opener = null;

  function render(n) {
    const p = pages.get(n);
    if (!p) return;
    current = n;
    content.replaceChildren(p.tpl.content.cloneNode(true));
    const h = content.querySelector('h2');
    if (h) h.id = 'page-dialog-title';
    crumb.textContent = p.crumb;
    tabs.forEach((t) => {
      const on = Number(t.dataset.goto) === n;
      if (on) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
    btnPrev.hidden = n <= 1;
    btnNext.hidden = n >= PAGE_COUNT;
    if (n < PAGE_COUNT) btnNext.querySelector('span').textContent = `Seite ${n + 1}`;
    if (n > 1) btnPrev.querySelector('span').textContent = `Seite ${n - 1}`;
    // "Backen" führt zum nächsten Schritt (oder zum Finale)
    btnBake.hidden = n > N;
    btnBake.firstChild.textContent = 'Backen ';
    dlgBody.scrollTop = 0;
  }

  function openPage(n, from) {
    if (!pages.has(n)) return;
    render(n);
    markSeen(n);
    if (!dlg.open) {
      opener = from || document.activeElement;
      dlg.classList.remove('is-closing');
      dlg.showModal();
      root.classList.add('dlg-open');
    } else {
      content.setAttribute('tabindex', '-1');
      content.focus({ preventScroll: true });
    }
    history.replaceState(null, '', `#seite-${n}`);
  }

  let closeTimer = null;
  function closePage(then) {
    if (!dlg.open) return;
    dlg.classList.add('is-closing');
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      dlg.close();
      dlg.classList.remove('is-closing');
      if (typeof then === 'function') then();
    }, reduce ? 0 : 200);
  }

  dlg.addEventListener('close', () => {
    root.classList.remove('dlg-open');
    history.replaceState(null, '', location.pathname + location.search);
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); closePage(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closePage(); });
  dlg.querySelector('.dlg-close').addEventListener('click', () => closePage());
  tabs.forEach((t) => t.addEventListener('click', () => openPage(Number(t.dataset.goto))));
  btnPrev.addEventListener('click', () => openPage(current - 1));
  btnNext.addEventListener('click', () => openPage(current + 1));
  btnBake.addEventListener('click', () => {
    const target = current < N ? steps[current] : document.getElementById('alle-seiten');
    opener = null;
    closePage(() => target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open-page]');
    if (b) openPage(Number(b.dataset.openPage), b);
  });

  /* ---------- Schritt geschafft ---------- */
  function completeStep(n) {
    if (done.has(n)) return;
    done.add(n);
    const sec = steps[n - 1];
    sec.classList.add('is-done');
    stations[n - 1].classList.add('is-done');
    tabs[n - 1].classList.add('is-done');
    bakedCount.textContent = done.size;
    // Die Seite öffnet sich NICHT automatisch: die Karte springt auf und wartet auf einen Klick.
    const card = sec.querySelector('.step-card');
    if (!card) return;
    setTimeout(() => {
      card.hidden = false;
      card.classList.add('is-new');
      const r = card.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 16) {
        card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
    }, reduce ? 0 : 700);
  }

  // Sobald eine Seite einmal geöffnet wurde, hört ihre Karte auf zu "winken"
  function markSeen(n) {
    const card = steps[n - 1] && steps[n - 1].querySelector('.step-card');
    if (card) card.classList.remove('is-new');
  }

  /* ---------- Folien (Seite 6) ---------- */
  function slideState(show) {
    const track = show.querySelector('.slides');
    const n = track.children.length;
    const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    show.querySelector('.slide-count').textContent = `${i + 1} / ${n}`;
    show.querySelector('.slide-prev').disabled = i <= 0;
    show.querySelector('.slide-next').disabled = i >= n - 1;
    return { track, i, n };
  }
  content.addEventListener('click', (e) => {
    const b = e.target.closest('.slide-prev, .slide-next');
    if (!b) return;
    const show = b.closest('.slideshow');
    const { track, i } = slideState(show);
    const to = b.classList.contains('slide-next') ? i + 1 : i - 1;
    track.scrollTo({ left: to * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  });
  content.addEventListener('scroll', (e) => {
    if (e.target.classList && e.target.classList.contains('slides')) slideState(e.target.closest('.slideshow'));
  }, true);
  content.addEventListener('keydown', (e) => {
    if (!e.target.classList || !e.target.classList.contains('slides')) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const show = e.target.closest('.slideshow');
    show.querySelector(e.key === 'ArrowRight' ? '.slide-next' : '.slide-prev').click();
  });
  new MutationObserver(() => {
    const show = content.querySelector('.slideshow');
    if (show) slideState(show);
  }).observe(content, { childList: true });

  window.Site = { completeStep, openPage };

  // Direkt-Link (#seite-3) öffnet die Seite
  const m = location.hash.match(/^#seite-(\d+)$/);
  if (m) setTimeout(() => openPage(Number(m[1])), reduce ? 0 : 1200);
})();
