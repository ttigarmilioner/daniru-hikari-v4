/* Daniru Hikari — общий скрипт внутренних страниц (цены, работы, кейсы).
   Тот же язык движения, что на главной, но без закреплённых сцен. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const motion = !reduced;
if (motion) root.classList.add('motion');

/* ── буквы ────────────────────────────────────────── */
function split(el, start = 0) {
  let i = start;
  for (const node of [...el.childNodes]) {
    if (node.nodeType === 1 && node.tagName !== 'SUP' && node.tagName !== 'BR') { i = split(node, i); continue; }
    if (node.nodeType !== 3) continue;
    const frag = document.createDocumentFragment();
    /* слова остаются целыми (перенос только между словами), буквы — отдельными span */
    node.textContent.split(/([ \t\n\r]+)/).forEach(part => {   /* неразрывный пробел остаётся внутри слова */
      if (!part) return;
      if (/^[ \t\n\r]+$/.test(part)) { frag.append(' '); return; }
      const word = document.createElement('span');
      word.className = 'word';
      for (const c of part) {
        const s = document.createElement('span');
        s.className = 'ch'; s.textContent = c; s.style.setProperty('--i', i++);
        word.append(s);
      }
      frag.append(word);
    });
    node.replaceWith(frag);
  }
  return i;
}
$$('[data-split-letters], [data-rise]').forEach(el => split(el));

function fit() {
  for (const el of $$('[data-fit]')) {
    el.style.fontSize = '100px';
    const w = el.getBoundingClientRect().width;
    const ps = getComputedStyle(el.parentElement);
    const avail = el.parentElement.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
    el.style.fontSize = Math.floor(100 * avail / w * 0.995) + 'px';
  }
}

/* ── появление ────────────────────────────────────── */
requestAnimationFrame(() => root.classList.add('ready'));
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}), {rootMargin: '0px 0px -10% 0px'});
$$('.h-big, [data-in], .foot-mark, [data-clip]').forEach(el => motion ? io.observe(el) : el.classList.add('is-in'));

/* ── меню ─────────────────────────────────────────── */
const menu = $('#menu'), menuBtn = $('.bar-menu');
/* меню раскрывается кругом из кнопки и сворачивается обратно в неё */
const openMenu = () => {
  const r = menuBtn.getBoundingClientRect();
  menu.style.setProperty('--ox', (r.left + r.width / 2) + 'px');
  menu.style.setProperty('--oy', (r.top + r.height / 2) + 'px');
  menu.showModal();
  menuBtn.setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-on')));
};
const closeMenu = () => {
  if (!menu.open) return;
  menu.classList.remove('is-on');
  setTimeout(() => menu.close(), motion ? 520 : 0);
};
menuBtn.addEventListener('click', openMenu);
$('.menu-close', menu).addEventListener('click', closeMenu);
menu.addEventListener('cancel', e => { e.preventDefault(); closeMenu(); });
menu.addEventListener('close', () => { menu.classList.remove('is-on'); menuBtn.setAttribute('aria-expanded', 'false'); });

/* ── плавная прокрутка колесом ────────────────────── */
let target = scrollY, current = scrollY, gliding = false;
const maxScroll = () => root.scrollHeight - innerHeight;
function glide() {
  current += (target - current) * 0.11;
  if (Math.abs(target - current) < 0.6) { current = target; gliding = false; }
  scrollTo(0, current);
  if (gliding) requestAnimationFrame(glide);
}
function glideTo(y) {
  target = clamp(y, 0, maxScroll());
  if (!gliding) { gliding = true; current = scrollY; requestAnimationFrame(glide); }
}
/* колесо отдаём элементу, только если он сам может прокрутиться в эту сторону */
function canScrollInside(el, dy) {
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    if (!/(auto|scroll)/.test(getComputedStyle(el).overflowY)) continue;
    if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
  }
  return false;
}
if (motion && finePointer) {
  addEventListener('wheel', e => {
    if (e.ctrlKey || menu.open || root.classList.contains('modal-open') || canScrollInside(e.target, e.deltaY)) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const step = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!gliding) target = scrollY;
    glideTo(target + step);
  }, {passive: false});
  addEventListener('scroll', () => { if (!gliding) target = current = scrollY; }, {passive: true});
  addEventListener('keydown', () => { gliding = false; }, {passive: true});
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  const el = id === '#top' ? document.body : $(id);
  if (!el) return;
  e.preventDefault();
  if (menu.open) menu.close();
  const y = id === '#top' ? 0 : el.getBoundingClientRect().top + scrollY - 90;
  if (!motion) scrollTo(0, y); else if (finePointer) glideTo(y); else scrollTo({top: y, behavior: 'smooth'});
});

/* ── прокрутка: прогресс, шапка на светлом, параллакс ── */
let barY = scrollY;
const bar = $('#bar'), foot = $('.foot'), footMark = $('.foot-mark');
const lights = $$('[data-light]');
const parallax = $$('[data-speed]');
let queued = false;
function schedule() { if (!queued) { queued = true; requestAnimationFrame(update); } }
function update() {
  queued = false;
  const y = scrollY, vh = innerHeight;
  root.classList.toggle('is-scrolled', y > 80);
  bar.classList.toggle('on-light', lights.some(s => { const r = s.getBoundingClientRect(); return r.top <= 42 && r.bottom > 42; }));
  /* шапка уезжает при прокрутке вниз и возвращается, стоит чуть потянуть вверх */
  const dy = y - barY;
  if (Math.abs(dy) > 6) { bar.classList.toggle('is-hidden', dy > 0 && y > vh * .9 && !root.classList.contains('menu-open')); barY = y; }
  if (!motion) return;
  for (const el of parallax) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) continue;
    const k = (r.top + r.height / 2 - vh / 2) / vh;
    el.style.setProperty('--py', (k * parseFloat(el.dataset.speed) * -100).toFixed(1) + 'px');
  }
  const fr = foot.getBoundingClientRect();
  if (fr.top < vh) footMark.style.setProperty('--fy', ((1 - clamp((vh - fr.top) / fr.height)) * 90).toFixed(1) + 'px');
}
addEventListener('scroll', schedule, {passive: true});
let resizeTimer;
let lastW = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lastW && matchMedia('(pointer: coarse)').matches) { schedule(); return; }
  lastW = innerWidth;
  clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { fit(); schedule(); }, 120);
});
document.fonts.ready.then(() => { fit(); schedule(); });
fit(); schedule();

/* ── курсор, магнитные кнопки, картинка за курсором ── */
if (motion && finePointer) {
  root.classList.add('has-cursor');
  const cur = $('.cursor'), label = $('span', cur);
  const peek = $('.peek'), peekImg = peek && $('img', peek);
  let mx = -100, my = -100, cx = -100, cy = -100, px = -100, py = -100;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, {passive: true});
  (function loop() {
    cx += (mx - cx) * .2; cy += (my - cy) * .2;
    cur.style.setProperty('--cx', cx.toFixed(1) + 'px'); cur.style.setProperty('--cy', cy.toFixed(1) + 'px');
    if (peek) {
      px += (mx - px) * .12; py += (my - py) * .12;
      peek.style.setProperty('--x', px.toFixed(1) + 'px'); peek.style.setProperty('--y', py.toFixed(1) + 'px');
      peek.style.setProperty('--r', clamp((mx - px) * .06, -8, 8).toFixed(2) + 'deg');
    }
    requestAnimationFrame(loop);
  })();
  document.addEventListener('pointerover', e => {
    const tagged = e.target.closest('[data-cursor]');
    const link = e.target.closest('a, button, summary, label, input, textarea');
    cur.classList.toggle('is-label', !!tagged);
    cur.classList.toggle('is-link', !tagged && !!link);
    label.textContent = tagged ? tagged.dataset.cursor : '';
    if (peek) {
      const row = e.target.closest('[data-peek]');
      if (row) { if (peekImg.getAttribute('src') !== row.dataset.peek) peekImg.src = row.dataset.peek; peek.classList.add('on'); }
      else peek.classList.remove('on');
    }
  });
  document.addEventListener('pointerleave', () => { mx = my = -100; peek?.classList.remove('on'); });
  for (const el of $$('.btn, .pill, .all-cases, .bar-logo')) {
    el.addEventListener('pointermove', e => {
      const b = el.getBoundingClientRect();
      el.style.translate = ((e.clientX - b.left - b.width / 2) * .22).toFixed(1) + 'px ' + ((e.clientY - b.top - b.height / 2) * .3).toFixed(1) + 'px';
    });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  }
}

/* ── фильтр работ ─────────────────────────────────── */
const chips = $$('[data-filter]');
chips.forEach(chip => chip.addEventListener('click', () => {
  const key = chip.dataset.filter;
  chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
  $$('.windex-item').forEach((row, i) => {
    const show = key === 'all' || row.dataset.cat === key;
    row.hidden = !show;
    if (show && motion) { row.classList.remove('is-shown'); void row.offsetWidth; row.classList.add('is-shown'); }
  });
}));

/* ── FAQ: открыт только один вопрос (запасной вариант для браузеров без details[name]) ── */
document.querySelectorAll('details[name="faq"]').forEach(d => d.addEventListener('toggle', () => {
  if (d.open) document.querySelectorAll('details[name="faq"][open]').forEach(o => { if (o !== d) o.open = false; });
}));

/* ── «Цены»: свиток — выбор формата меняет цену, срок и кнопку ── */
{
  const sc = document.querySelector('.pscroll');
  if (sc) {
    const out = sc.querySelector('.pscroll-out'), btn = sc.querySelector('.btn');
    sc.addEventListener('submit', e => e.preventDefault());
    sc.addEventListener('change', e => {
      const r = e.target.closest('input[name="pk"]');
      if (!r) return;
      out.querySelector('b').textContent = r.dataset.price;
      out.querySelector('.mono').textContent = r.dataset.term;
      out.classList.remove('is-swap'); void out.offsetWidth; out.classList.add('is-swap');
      btn.querySelector('span').textContent = r.dataset.cta;
      btn.dataset.kind = r.dataset.kind;
      btn.setAttribute('href', 'index.html?kind=' + encodeURIComponent(r.dataset.kind) + '#contact');
    });
  }
}

/* ── «Работы»: карточки кейсов чуть следуют за курсором ── */
{
  const fan = document.querySelector('.wfan');
  if (fan && matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const hero = fan.closest('.page-hero');
    let raf = 0, mx = 0, my = 0;
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; fan.style.transform = `translate3d(${(mx * 18).toFixed(1)}px,${(my * 14).toFixed(1)}px,0)`; });
    });
    hero.addEventListener('pointerleave', () => { fan.style.transform = ''; });
    fan.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)';
  }
}

/* ── меню на компьютере: справа картинка раздела, меняется при наведении на пункт ── */
{
  const m = document.getElementById('menu');
  if (m && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const up = (document.querySelector('link[rel="stylesheet"][href*="tune.css"]')?.getAttribute('href') || '').startsWith('../') ? '../' : '';
    const pics = [[/works\.html/, 'menu-works.webp'], [/#process/, 'menu-process.webp'], [/prices\.html/, 'menu-prices.webp'],
      [/#reviews/, 'menu-reviews.webp'], [/#faq/, 'menu-faq.webp'], [/#contact/, 'menu-contact.webp'], [/index\.html$/, 'fuji-900.webp']];
    const box = document.createElement('div');
    box.className = 'menu-peek'; box.setAttribute('aria-hidden', 'true');
    m.append(box);
    let shown = '';
    const show = src => {
      if (!src || src === shown) return;
      shown = src;
      const img = new Image(); img.src = src; img.alt = ''; img.decoding = 'async';
      box.append(img);
      requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('on')));
      const old = box.querySelectorAll('img');
      if (old.length > 2) old[0].remove();
    };
    m.querySelectorAll('nav a').forEach((a, i) => {
      const hit = pics.find(([re]) => re.test(a.getAttribute('href')));
      if (!hit) return;
      a.dataset.pic = up + 'assets/' + hit[1];
      a.addEventListener('pointerenter', () => show(a.dataset.pic));
      a.addEventListener('focus', () => show(a.dataset.pic));
      if (i === 0) show(a.dataset.pic);
    });
  }
}
