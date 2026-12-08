/* Daniru Hikari — концепт «Струна». Все сцены завязаны на прокрутку; при «уменьшить движение» страница статична. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wideQuery = matchMedia('(min-width: 1024px) and (min-height: 620px)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const motion = !reduced;
if (motion) root.classList.add('motion');

/* ── разбивка текста на буквы ─────────────────────── */
function splitLetters(el) {
  const text = el.textContent;
  el.textContent = '';
  [...text].forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = c === ' ' ? ' ' : c;
    s.style.setProperty('--i', i);
    el.append(s);
  });
  return $$('.ch', el);
}
function splitDeep(el) {          /* для реплик: сохраняет <mark> внутри строки */
  const out = [];
  const walk = node => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const c of child.textContent) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; frag.append(s); out.push(s); }
        child.replaceWith(frag);
      } else walk(child);
    }
  };
  walk(el);
  return out;
}
function splitOwnText(el, start = 0) {   /* делит текст на буквы, заходит во вложенные <span>, <sup> не трогает */
  let i = start;
  for (const node of [...el.childNodes]) {
    if (node.nodeType === 1 && node.tagName !== 'SUP') { i = splitOwnText(node, i); continue; }
    if (node.nodeType !== 3) continue;
    const frag = document.createDocumentFragment();
    for (const c of node.textContent) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c === ' ' ? ' ' : c; s.style.setProperty('--i', i++); frag.append(s); }
    node.replaceWith(frag);
  }
  return i;
}
$$('[data-split-letters]').forEach(splitLetters);
const markL = $('.mark-l'), markR = $('.mark-r');
splitOwnText(markR, splitOwnText(markL));
$$('.ch', markL).forEach((c, i, all) => c.style.setProperty('--k', all.length - 1 - i));   /* от центра к краю */
$$('.ch', markR).forEach((c, i) => c.style.setProperty('--k', i));
$$('[data-rise]').forEach(el => splitOwnText(el));

/* ── вордмарк по ширине экрана ────────────────────── */
function fit() {
  for (const el of $$('[data-fit]')) {
    el.style.fontSize = '100px';
    const w = el.getBoundingClientRect().width;
    const sup = el.parentElement.querySelector('sup');
    const ps = getComputedStyle(el.parentElement);
    const avail = el.parentElement.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight) - (sup ? sup.getBoundingClientRect().width + 8 : 0);
    el.style.fontSize = Math.floor(100 * avail / w * 0.995) + 'px';
  }
  /* имя на первом экране: две половины, каждая ~40% ширины, одним кеглем */
  const mark = markL.parentElement;
  markL.style.fontSize = markR.style.fontSize = '100px';
  const widest = Math.max(markL.getBoundingClientRect().width, markR.getBoundingClientRect().width);
  const share = innerWidth < 768 ? .5 : innerWidth <= 1180 ? .37 : .4;
  markL.style.fontSize = markR.style.fontSize = Math.floor(100 * mark.clientWidth * share / widest) + 'px';
}

/* ── прелоадер: каждое открытие страницы, кроме перехода по якорю ── */
const loader = $('#loader');
function reveal() {
  root.style.setProperty('--d', '.05s');
  root.classList.add('ready');
  root.classList.remove('intro');
  setTimeout(() => root.classList.add('settled'), 2800);
}
if (motion && !location.hash) {
  root.classList.add('intro');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  const count = $('.loader-count b', loader), line = $('.loader-line', loader), sun = $('.loader-sun');
  const t0 = performance.now(), minTime = 2100;
  let loaded = document.readyState === 'complete';
  addEventListener('load', () => { loaded = true; }, {once: true});
  const tick = now => {
    const t = now - t0;
    const shown = Math.min(loaded ? 100 : 92, Math.round(100 * clamp(t / minTime)));
    count.textContent = shown;
    line.style.setProperty('--p', (shown / 100).toFixed(3));
    if ((loaded && t >= minTime) || t > 4500) {
      count.textContent = 100;
      line.style.setProperty('--p', 1);
      dawn();
    } else requestAnimationFrame(tick);
  };
  /* 光 вспыхивает, становится солнцем, солнце улетает на своё место на картине, и от него раскрывается сайт */
  const dawn = () => {
    loader.classList.add('is-lit');
    setTimeout(() => {
      const k = $('.loader-kanji', loader).getBoundingClientRect();
      const a = $('.hero-art').getBoundingClientRect();
      const d = Math.max(60, a.width * .245);
      const tx = Math.min(innerWidth + d / 3, a.left + a.width * .772), ty = Math.max(d / 3, a.top + a.height * .159);
      sun.style.setProperty('--sd', d + 'px');
      sun.style.setProperty('--x', (k.left + k.width / 2) + 'px');
      sun.style.setProperty('--y', (k.top + k.height / 2) + 'px');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        sun.style.setProperty('--s', (k.width * .7 / d).toFixed(3));
        sun.classList.add('on');
        loader.classList.add('is-sun');
      }));
      setTimeout(() => {
        loader.style.setProperty('--sx', tx + 'px');
        loader.style.setProperty('--sy', ty + 'px');
        sun.classList.add('fly');
        sun.classList.remove('on');
        sun.style.setProperty('--x', tx + 'px');
        sun.style.setProperty('--y', ty + 'px');
        sun.style.setProperty('--s', 1);
        loader.classList.add('is-open');
        setTimeout(reveal, 200);
      }, 800);
      setTimeout(() => { loader.classList.add('is-gone'); sun.classList.add('is-gone'); }, 3000);
    }, 480);
  };
  requestAnimationFrame(tick);
} else {
  loader.classList.add('is-gone');
  requestAnimationFrame(reveal);
}

/* ── плавная прокрутка колесом (тачпады и телефоны остаются нативными) ── */
const menu = $('#menu');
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
function goTo(el) {
  const y = el.getBoundingClientRect().top + scrollY - (el.id === 'top' ? 0 : 0);
  if (!motion) { scrollTo(0, y); return; }
  if (finePointer) glideTo(y); else scrollTo({top: y, behavior: 'smooth'});
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.hasAttribute('data-contact')) return;
  const el = a.getAttribute('href') === '#top' ? document.body : $(a.getAttribute('href'));
  if (!el) return;
  e.preventDefault();
  if (menu.open) menu.close();
  goTo(el === document.body ? $('#top') : el);
  history.replaceState(null, '', a.getAttribute('href') === '#top' ? location.pathname : a.getAttribute('href'));
});

/* ── меню ─────────────────────────────────────────── */
const menuBtn = $('.bar-menu');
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

/* ── элементы сцен ────────────────────────────────── */
const bar = $('#bar');
const pathSun = $('.path-sun'), helloPin = $('.hello .pin');
const chatQuery = matchMedia('(max-width: 767px)');
let chatMode = false;
const hero = $('.hero'), heroGuide = $('.hero-guide'), heroArt = $('.hero-art'), heroMark = $('.mark') || hero, path = $('.path'), hello = $('.hello'), works = $('.works'), process = $('.process'), formats = $('.formats');
const contact = $('.contact'), foot = $('.foot'), footMark = $('.foot-mark'), contactFrame = $('.contact-frame'), contactGuide = $('.contact-guide');
const lightSections = [works, process, formats];
const words = $$('.pw').map(w => ({el: w, ch: $$('.ch', w)}));
const pathCount = $('.path-count b');
const bristles = $$('.brush path'), lags = [0, .035, .07, .025, .1];
const jp = $$('.path-jp span');
const drops = [];
(() => {   /* капли туши вдоль главного волоска кисти */
  const core = bristles[0], g = $('.drops'), len = core.getTotalLength();
  [[.1, 14, 4], [.21, -18, 6], [.33, 22, 3], [.46, -12, 8], [.55, 26, 4], [.68, -20, 5], [.79, 16, 7], [.9, -24, 3.5]].forEach(([t, off, rad]) => {
    const a = core.getPointAtLength(len * t), b = core.getPointAtLength(Math.min(len, len * t + 2));
    const nx = -(b.y - a.y), ny = b.x - a.x, nl = Math.hypot(nx, ny) || 1;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (a.x + nx / nl * off).toFixed(1)); c.setAttribute('cy', (a.y + ny / nl * off).toFixed(1)); c.setAttribute('r', rad);
    g.append(c); drops.push({el: c, t});
  });
})();
const fcards = $$('.fcard');
const lines = $$('.hl').map(l => ({el: l, ch: splitDeep(l)}));
const ticks = $$('.hello-ticks li');
const track = $('.works-track'), cards = $$('.work'), worksIdx = $('.works-idx b');
const pwords = $$('.pword'), psteps = $$('.pstep');
let processScene = false, prail = [], pcount = null;
const pwordBox = $('.process-word');
const fill = $('[data-fill]');
let fillWords = [];
if (fill) {
  const text = fill.textContent.trim().split(/\s+/);
  fill.textContent = '';
  fillWords = text.map((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; fill.append(s, i < text.length - 1 ? ' ' : ''); return s; });
}

/* панорама из пикселей */
const pano = $('.hello-pano'), canvas = $('canvas', pano), panoImg = $('img', pano), ctx = canvas.getContext('2d');
const small = document.createElement('canvas'), sctx = small.getContext('2d');
let lastPx = -1;
function drawPano(px) {
  if (!panoImg.complete || !panoImg.naturalWidth) return;
  const w = pano.clientWidth, h = pano.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; lastPx = -1; }
  if (px === lastPx) return;
  lastPx = px;
  const ir = panoImg.naturalWidth / panoImg.naturalHeight, cr = w / h;
  let sw, sh, sx, sy;
  if (ir > cr) { sh = panoImg.naturalHeight; sw = sh * cr; sx = (panoImg.naturalWidth - sw) / 2; sy = 0; }
  else { sw = panoImg.naturalWidth; sh = sw / cr; sx = 0; sy = (panoImg.naturalHeight - sh) * .55; }
  if (px <= 1) { ctx.imageSmoothingEnabled = true; ctx.drawImage(panoImg, sx, sy, sw, sh, 0, 0, cw, ch); return; }
  const tw = Math.max(2, Math.round(w / px)), th = Math.max(1, Math.round(h / px));
  small.width = tw; small.height = th;
  sctx.drawImage(panoImg, sx, sy, sw, sh, 0, 0, tw, th);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, tw, th, 0, 0, cw, ch);
}
panoImg.addEventListener('load', () => { lastPx = -1; schedule(); });
if (motion) panoImg.loading = 'eager';

/* ── размеры закреплённых сцен ────────────────────── */
let trackShift = 0;
function measure() {
  root.classList.toggle('motion-wide', motion && wideQuery.matches);
  if (root.classList.contains('motion-wide')) {
    track.style.transform = 'none';
    trackShift = Math.max(0, track.scrollWidth - innerWidth);
    works.style.setProperty('--len', (trackShift + innerHeight * 1.15) + 'px');
  } else { trackShift = 0; works.style.removeProperty('--len'); }
  path.style.setProperty('--len', '330vh');
  chatMode = chatQuery.matches;
  hello.classList.toggle('hello-chat', chatMode);
  if (chatMode) hello.style.removeProperty('--len'); else hello.style.setProperty('--len', '380vh');
  processScene = motion && chatQuery.matches;
  process.classList.toggle('process-scene', processScene);
  process.style.setProperty('--len', processScene ? '420vh' : '460vh');
  lastStep = -1;
  fit();
  track.style.removeProperty('transform');
  lastPx = -1;
  schedule();
}

/* ── главный цикл прокрутки ───────────────────────── */
let queued = false;
function schedule() { if (!queued) { queued = true; requestAnimationFrame(update); } }
const near = r => r.bottom > -100 && r.top < innerHeight + 100;
let barY = scrollY;
{ /* нить прогресса для телефонной сцены процесса */
  const rail = document.createElement('div');
  rail.className = 'process-rail wrap'; rail.setAttribute('aria-hidden', 'true');
  rail.innerHTML = '<span class="mono"><b>01</b> / 05</span><p>' + '<i></i>'.repeat(5) + '</p>';
  $('.process-pin').append(rail);
  prail = $$('i', rail); pcount = $('b', rail);
}
let lastWord = -1, lastLine = -1, lastStep = -1, lastCard = -1, lastY = scrollY, vel = 0;

function update() {
  queued = false;
  const y = scrollY, vh = innerHeight, vw = innerWidth;
  root.classList.toggle('is-scrolled', y > vh * .6);
  bar.classList.toggle('on-light', lightSections.some(s => { const r = s.getBoundingClientRect(); return r.top <= 42 && r.bottom > 42; }));
  /* шапка уезжает при прокрутке вниз и возвращается, стоит чуть потянуть вверх */
  const dy = y - barY;
  if (Math.abs(dy) > 6) { bar.classList.toggle('is-hidden', dy > 0 && y > vh * .9 && !root.classList.contains('menu-open')); barY = y; }

  if (!motion) return;

  /* первый экран: вордмарк, персонаж и гора едут с разной скоростью */
  if (y < vh * 1.2) {
    heroGuide.style.setProperty('--gy', (y * .12).toFixed(1) + 'px');
    heroGuide.style.setProperty('--gs', (1 + y / vh * .05).toFixed(4));
    heroArt.style.setProperty('--ay', (y * .45).toFixed(1) + 'px');
    heroMark.style.setProperty('--sink', clamp(y / (vh * .8)).toFixed(4));
  }

  /* «Замысел → Чертёж → Сайт» */
  let r = path.getBoundingClientRect();
  if (near(r)) {
    const pp = clamp((vh - r.top) / r.height);
    words.forEach((w, i) => {
      const local = pp * 3.15 - i * .88 - .1, n = w.ch.length, last = i === words.length - 1;   /* следующее слово проявляется, пока гаснет текущее */
      w.ch.forEach((c, j) => {
        const a = clamp((local - j / n * .3) / .28);
        const b = last ? 0 : clamp((local - .74 - j / n * .14) / .16);
        const o = a * (1 - b);
        c.style.setProperty('--o', o.toFixed(3));
        c.style.setProperty('--b', ((1 - o) * 22).toFixed(1));
      });
    });
    const wi = Math.min(2, Math.max(0, Math.floor((pp * 3.15 - .1 - .45) / .88 + 1)));
    if (wi !== lastWord) { lastWord = wi; pathCount.textContent = '0' + (wi + 1); jp.forEach((j, k) => j.classList.toggle('is-on', k === wi)); }
    const sweep = clamp((pp - .08) / .82);
    bristles.forEach((b, k) => { b.style.strokeDashoffset = (1 - clamp((sweep - lags[k]) / (1 - lags[k]))).toFixed(4); });
    drops.forEach(d => d.el.classList.toggle('on', sweep > d.t + .02));
    pathSun.style.setProperty('--sy', ((1 - pp) * vh * .42).toFixed(1) + 'px');
    pathSun.style.setProperty('--ss', (.5 + pp * .5).toFixed(3));
    pathSun.style.setProperty('--so', (.25 + pp * .75).toFixed(3));
  }

  /* знакомство: пиксели → картинка, реплики печатаются прокруткой */
  r = hello.getBoundingClientRect();
  if (near(r) && !chatMode) {
    const run = r.height - vh, q = clamp(-r.top / run);
    const t = clamp((vh - r.top) / (vh + run * .22));
    drawPano(t >= 1 ? 1 : Math.round(2 + Math.pow(1 - t, 2) * 64));
    pano.style.setProperty('--kq', q.toFixed(4));
    const lp = clamp((q - .14) / .8) * lines.length;
    const li = Math.min(lines.length - 1, Math.floor(lp)), local = lp - li;
    if (li !== lastLine) { lines.forEach((l, k) => l.el.classList.toggle('is-on', k === li)); lastLine = li; }
    const l = lines[li], shown = Math.ceil(clamp(local / .62) * l.ch.length);
    l.ch.forEach((c, k) => c.classList.toggle('on', k < shown || q >= .99));
    ticks.forEach((tk, k) => tk.style.setProperty('--t', k < li ? 1 : k > li ? 0 : clamp(local / .62).toFixed(3)));
    const wr = works.getBoundingClientRect();
    const k = clamp((vh - wr.top) / vh);
    helloPin.style.setProperty('--hs', (1 - k * .06).toFixed(4));
    helloPin.style.setProperty('--ho', (1 - k * .55).toFixed(3));
  }

  /* работы: лента едет вбок, карточки раскрываются */
  r = works.getBoundingClientRect();
  if (near(r) && trackShift) {
    const wp = clamp(-r.top / (r.height - vh));
    track.style.setProperty('--tx', (-wp * trackShift).toFixed(1) + 'px');
    works.style.setProperty('--wp', wp.toFixed(4));
    let best = 0, bestD = 1e9;
    cards.forEach((c, i) => {
      const cr = c.getBoundingClientRect();
      c.style.setProperty('--in', clamp((vw - cr.left + 40) / (vw * .38)).toFixed(3));
      c.style.setProperty('--px', (((cr.left + cr.width / 2) - vw / 2) / vw * -7).toFixed(2) + '%');
      const d = Math.abs(cr.left - vw * .1);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best !== lastCard) { lastCard = best; worksIdx.textContent = String(best + 1).padStart(2, '0'); }
    vel += (y - lastY - vel) * .18;
    const sk = Math.abs(vel) < .05 ? 0 : clamp(vel * -.045, -5, 5);
    track.style.setProperty('--sk', sk.toFixed(2) + 'deg');
    if (sk) schedule();
  }
  lastY = y;

  /* форматы: карточки ложатся стопкой, нижние уменьшаются и темнеют */
  if (root.classList.contains('motion-wide')) {
    r = formats.getBoundingClientRect();
    if (near(r)) {
      const tops = fcards.map(c => c.getBoundingClientRect().top), h = fcards[0].offsetHeight;
      const stuck = fcards.map((c, i) => clamp(1 - (tops[i] - (100 + i * 54)) / h));
      fcards.forEach((c, i) => {
        let depth = 0;
        for (let j = i + 1; j < fcards.length; j++) depth += stuck[j];
        c.style.setProperty('--fd', depth.toFixed(3));
      });
    }
  }

  /* процесс: огромное слово меняется по шагам */
  r = process.getBoundingClientRect();
  if (near(r) && (processScene || root.classList.contains('motion-wide'))) {
    const q = clamp(-r.top / (r.height - vh));
    const step = Math.min(4, Math.floor(q * 5));
    if (processScene) prail.forEach((s, i) => s.style.setProperty('--p', clamp(q * 5 - i).toFixed(3)));
    if (step !== lastStep) {
      lastStep = step;
      pwords.forEach((w, i) => { w.classList.toggle('is-on', i === step); w.classList.toggle('is-past', i < step); });
      psteps.forEach((s, i) => { s.classList.toggle('is-on', i === step); s.classList.toggle('is-done', i < step); });
      if (pcount) { pcount.textContent = String(step + 1).padStart(2, '0'); pwordBox.dataset.n = step + 1; }
    }
  }

  /* отзыв: слова заливаются светом */
  if (fill) {
    r = fill.getBoundingClientRect();
    if (near(r)) {
      const t = clamp((vh * .82 - r.top) / (r.height + vh * .3));
      const n = fillWords.length;
      fillWords.forEach((w, i) => w.style.setProperty('--f', clamp(t * n * 1.2 - i).toFixed(2)));
    }
  }

  /* заявка: карточка поднимается, персонаж выходит */
  r = contact.getBoundingClientRect();
  if (near(r)) {
    const k = clamp((vh - r.top) / (vh * .9));
    contactFrame.style.setProperty('--fy', ((1 - k) * 60).toFixed(1) + 'px');
    contactGuide.style.setProperty('--gx', ((1 - k) * -70).toFixed(1) + 'px');
  }

  r = foot.getBoundingClientRect();
  if (near(r)) footMark.style.setProperty('--fy', ((1 - clamp((vh - r.top) / r.height)) * 90).toFixed(1) + 'px');
}
addEventListener('scroll', schedule, {passive: true});
let resizeTimer;
/* в браузерах Telegram, Safari и Chrome на телефоне панель прячется при прокрутке и шлёт resize:
   сцены пересчитываем только когда меняется ширина, иначе страница дёргается */
let lastW = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lastW && matchMedia('(pointer: coarse)').matches) { schedule(); return; }
  lastW = innerWidth;
  clearTimeout(resizeTimer); resizeTimer = setTimeout(measure, 120);
});
wideQuery.addEventListener('change', measure);
chatQuery.addEventListener('change', measure);
document.fonts.ready.then(measure);
measure();

if (!motion) {   /* статичный режим: всё сразу видно */
  lines.forEach(l => { l.el.classList.add('is-on'); l.ch.forEach(c => c.classList.add('on')); });
  pwords[0]?.classList.add('is-on');
}

/* ── появление заголовков и карточек ──────────────── */
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}), {rootMargin: '0px 0px -12% 0px'});
$$('.h-big, [data-in], .foot-mark').forEach(el => motion ? io.observe(el) : el.classList.add('is-in'));

/* ── курсор ───────────────────────────────────────── */
if (motion && finePointer) {
  root.classList.add('has-cursor');
  const cur = $('.cursor'), label = $('span', cur);
  let mx = -100, my = -100, cx = -100, cy = -100;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, {passive: true});
  let hx = 0, hy = 0;
  (function loop() {
    cx += (mx - cx) * .2; cy += (my - cy) * .2;
    cur.style.setProperty('--cx', cx.toFixed(1) + 'px'); cur.style.setProperty('--cy', cy.toFixed(1) + 'px');
    if (scrollY < innerHeight && mx > 0) {   /* первый экран чуть поворачивается за мышью */
      const tx = (mx / innerWidth - .5) * 2, ty = (my / innerHeight - .5) * 2;
      if (Math.abs(tx - hx) > .002 || Math.abs(ty - hy) > .002) {
        hx += (tx - hx) * .06; hy += (ty - hy) * .06;
        hero.style.setProperty('--mx', hx.toFixed(3)); hero.style.setProperty('--mz', hy.toFixed(3));
      }
    }
    requestAnimationFrame(loop);
  })();
  /* магнитные кнопки: тянутся к курсору, отпускают с пружиной */
  for (const el of $$('.btn, .pill, .all-cases, .bar-logo')) {
    el.addEventListener('pointermove', e => {
      const b = el.getBoundingClientRect();
      const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      el.style.translate = (dx * .22).toFixed(1) + 'px ' + (dy * .3).toFixed(1) + 'px';
    });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  }
  document.addEventListener('pointerover', e => {
    const tagged = e.target.closest('[data-cursor]');
    const link = e.target.closest('a, button, summary, label, input, textarea');
    cur.classList.toggle('is-label', !!tagged);
    cur.classList.toggle('is-link', !tagged && !!link);
    label.textContent = tagged ? tagged.dataset.cursor : '';
  });
  document.addEventListener('pointerleave', () => { mx = my = -100; });
}

/* ── FAQ: открыт только один вопрос (запасной вариант для браузеров без details[name]) ── */
document.querySelectorAll('details[name="faq"]').forEach(d => d.addEventListener('toggle', () => {
  if (d.open) document.querySelectorAll('details[name="faq"][open]').forEach(o => { if (o !== d) o.open = false; });
}));

/* ── телефоны: прайс-лист форматов, переписка в «знакомстве», прогресс ленты работ ── */
(() => {
  /* форматы на телефоне: строка-прайс раскрывает карточку, открыта одна */
  const fcs = $$('.fcard');
  fcs.forEach((c, i) => {
    const pic = $('.fcard-pic', c), body = $('.fcard-body', c), price = $('.price', c);
    if (!pic || !body || !price) return;
    const more = document.createElement('div'), inner = document.createElement('div');
    more.className = 'fmore'; more.id = 'fmore-' + i; inner.className = 'fmore-in';
    pic.before(more); inner.append(pic, body); more.append(inner);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fsum';
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', more.id);
    const img = document.createElement('img');
    img.loading = 'lazy'; img.decoding = 'async'; img.alt = ''; img.width = img.height = 56; img.src = $('img', pic).getAttribute('src');
    const nm = document.createElement('span'); nm.className = 'fsum-name';
    nm.append($('.fcard-top span', c).textContent);
    const sm = document.createElement('small'); sm.className = 'mono'; sm.textContent = $('.mono', price).textContent; nm.append(sm);
    const pr = document.createElement('span'); pr.className = 'fsum-price'; pr.textContent = price.firstChild.textContent.trim();
    const ic = document.createElement('i'); ic.setAttribute('aria-hidden', 'true');
    b.append(img, nm, pr, ic);
    c.prepend(b);
    b.addEventListener('click', () => {
      const open = !c.classList.contains('is-open');
      fcs.forEach(o => { o.classList.remove('is-open'); $('.fsum', o)?.setAttribute('aria-expanded', 'false'); });
      if (open) { c.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });
  const rail = $('.works-rail'), wbar = $('.works-line i'), widx = $('.works-idx b'), wc = $$('.work');
  if (rail && wbar) {
    let q = false;
    rail.addEventListener('scroll', () => {
      if (q || root.classList.contains('motion-wide')) return;
      q = true;
      requestAnimationFrame(() => {
        q = false;
        const max = rail.scrollWidth - rail.clientWidth;
        const p = max > 0 ? rail.scrollLeft / max : 0;
        wbar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
        widx.textContent = String(Math.min(wc.length, Math.round(p * (wc.length - 1)) + 1)).padStart(2, '0');
      });
    }, {passive: true});
  }
})();

/* ── знакомство на телефоне: реплики приходят по одной, перед каждой — «печатает…» ── */
(() => {
  const box = $('.hello'), msgs = $$('.hello .hl');
  if (!box || !msgs.length) return;
  let started = false;
  const play = () => {
    if (started || !box.classList.contains('hello-chat')) return;
    started = true;
    if (!motion) { msgs.forEach(m => m.classList.add('in')); return; }
    let i = 0;
    const next = () => {
      const m = msgs[i++];
      if (!m) return;
      m.classList.add('typing');
      setTimeout(() => { m.classList.remove('typing'); m.classList.add('in'); setTimeout(next, 260); }, 650 + Math.min(900, m.textContent.length * 9));
    };
    next();
  };
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { play(); if (started) o.disconnect(); } }), {rootMargin: '0px 0px -30% 0px'}).observe($('.hello .pin'));
})();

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
