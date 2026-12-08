/* Daniru Hikari — заявка: форма, черновик, отправка и попап. Общая для главной и внутренних страниц. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
/* ── заявка ───────────────────────────────────────── */
const form = $('#brief');
const DRAFT = 'hikari-brief';
const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT)) || {}; } catch { return {}; } };
const writeDraft = patch => { try { sessionStorage.setItem(DRAFT, JSON.stringify({...readDraft(), ...patch})); } catch {} };
function phoneDigits(v) {
  v = v.trim();
  const d = v.replace(/\D/g, '');
  return (v.startsWith('+7') || /^[78]/.test(d) && (v.startsWith('8') || v.startsWith('7') || d.length > 10) ? d.slice(1) : d).slice(0, 10);
}
function formatPhone(v, final = false) {
  const d = phoneDigits(v);
  if (!d) return !final && /\d/.test(v) ? '+7 (' : '';
  let out = '+7 (' + d.slice(0, 3);
  if (d.length >= 3) out += ') ' + d.slice(3, 6);
  if (d.length >= 6) out += '-' + d.slice(6, 8);
  if (d.length >= 8) out += '-' + d.slice(8, 10);
  return out;
}
const tgName = v => v.trim().replace(/^(https?:\/\/)?(t\.me|telegram\.me)\//i, '').replace(/^@/, '');
if (form) {
  const done = $('#brief-done'), ref = $('#brief-ref'), status = $('#done-status');
  const name = $('#brief-name'), phone = $('#brief-phone'), tg = $('#brief-tg'), task = $('#brief-task');
  const telegram = form.dataset.telegram;
  let reference = '';
  const kind = () => form.elements.kind.value;
  const setReference = title => { reference = title || ''; ref.hidden = !reference; $('b', ref).textContent = reference ? '«' + reference + '»' : ''; };
  $('button', ref).addEventListener('click', () => { setReference(''); writeDraft({ref: ''}); });
  function checkName() {
    const message = name.value.trim().length < 2 ? 'Напишите, как к вам обращаться.' : '';
    name.setAttribute('aria-invalid', String(!!message));
    $('#brief-name-error').textContent = message;
    return !message;
  }
  function checkContact() {
    const p = phone.value.trim(), t = tgName(tg.value);
    const phoneBad = p && phoneDigits(p).length !== 10, tgBad = t && !/^[A-Za-z0-9_]{5,32}$/.test(t);
    let message = '';
    if (!p && !t) message = 'Оставьте телефон или Telegram — по нему я свяжусь.';
    else if (phoneBad) message = 'Проверьте номер: после +7 нужно 10 цифр.';
    else if (tgBad) message = 'Ник в Telegram — от 5 символов: латиница, цифры и «_».';
    phone.setAttribute('aria-invalid', String(!p && !t || !!phoneBad));
    tg.setAttribute('aria-invalid', String(!p && !t || !!tgBad));
    $('#brief-contact-error').textContent = message;
    return !message;
  }
  phone.addEventListener('input', e => { if (e.inputType && e.inputType.startsWith('delete')) return; phone.value = formatPhone(phone.value); });
  phone.addEventListener('blur', () => { if (phone.value) phone.value = formatPhone(phone.value, true); if (phone.value || tg.value) checkContact(); });
  tg.addEventListener('blur', () => { const t = tgName(tg.value); tg.value = t ? '@' + t : ''; if (phone.value || tg.value) checkContact(); });
  name.addEventListener('blur', () => { if (name.value) checkName(); });
  const save = () => writeDraft({name: name.value, phone: phone.value, tg: tg.value, task: task.value, kind: kind(), ref: reference});
  for (const field of [name, phone, tg, task]) field.addEventListener('input', () => {
    if (field === name && name.getAttribute('aria-invalid') === 'true') checkName();
    if ((field === phone || field === tg) && $('#brief-contact-error').textContent) checkContact();
    save();
  });
  form.addEventListener('change', save);
  const draft = readDraft();
  name.value = draft.name || ''; phone.value = draft.phone || ''; tg.value = draft.tg || ''; task.value = draft.task || '';
  if (draft.kind) { const radio = $$('input[name="kind"]', form).find(r => r.value === draft.kind); if (radio) radio.checked = true; }
  if (draft.ref) setReference(draft.ref);
  /* пришли со страницы цен или кейса: формат и кейс уже выбраны */
  const params = new URLSearchParams(location.search);
  if (params.get('kind')) { const radio = $$('input[name="kind"]', form).find(r => r.value === params.get('kind')); if (radio) radio.checked = true; }
  if (params.get('ref')) setReference(params.get('ref'));
  if (params.has('kind') || params.has('ref')) { save(); history.replaceState(null, '', location.pathname + location.hash); }

  const contacts = () => [phone.value.trim() && 'тел. ' + phone.value.trim(), tgName(tg.value) && 'Telegram @' + tgName(tg.value)].filter(Boolean);
  const message = () => ['Здравствуйте! Хочу обсудить сайт.', 'Имя: ' + name.value.trim(),
    phone.value.trim() && 'Телефон: ' + phone.value.trim(), tgName(tg.value) && 'Telegram: @' + tgName(tg.value),
    kind() && 'Формат: ' + kind(), reference && 'Ориентир из портфолио: «' + reference + '»', task.value.trim() && 'Задача: ' + task.value.trim()].filter(Boolean).join('\n');
  async function deliver() {
    if (!/^https?:$/.test(location.protocol) || location.hostname.endsWith('.github.io')) return false;
    try {
      const reply = (name.value.trim() + '; ' + contacts().join('; ')).slice(0, 150);
      const response = await fetch('/api/requests', {method: 'POST', headers: {'Content-Type': 'application/json'}, signal: AbortSignal.timeout(7000),
        body: JSON.stringify({id: crypto.randomUUID(), kind: kind() || 'Пока не знаю', task: task.value.trim() || 'Без комментария', reply, reference})});
      return response.status === 201;
    } catch { return false; }
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const okName = checkName(), okContact = checkContact();
    if (!okName) { name.focus(); return; }
    if (!okContact) { (phone.value || !tg.value ? phone : tg).focus(); return; }
    const button = $('[type="submit"]', form), text = message();
    button.disabled = true;
    const delivered = await deliver();
    button.disabled = false;
    status.textContent = '';
    $('#done-title').textContent = delivered ? 'Заявка принята' : 'Остался один шаг';
    $('#done-text').textContent = delivered
      ? `Спасибо, ${name.value.trim()}! Свяжусь с вами: ${contacts().join(', ')}.`
      : 'Заявка собрана. Откройте Telegram — текст уже будет в поле ввода, останется нажать «Отправить». Если Telegram нет, скопируйте текст и пришлите на Профи.ру.';
    $('#done-message').textContent = text; $('#done-message').hidden = delivered;
    $('#done-tg').href = telegram + '?text=' + encodeURIComponent(text); $('#done-tg').hidden = delivered;
    $('#done-copy').hidden = delivered;
    form.hidden = true; done.hidden = false; done.focus({preventScroll: true});
    if (delivered) { try { sessionStorage.removeItem(DRAFT); } catch {} form.reset(); setReference(''); }
  });
  $('#done-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#done-message').textContent); status.textContent = 'Текст заявки скопирован.'; }
    catch { const range = document.createRange(); range.selectNodeContents($('#done-message')); getSelection().removeAllRanges(); getSelection().addRange(range); status.textContent = 'Текст выделен — скопируйте его.'; }
  });
  $('#done-new').addEventListener('click', () => { done.hidden = true; form.hidden = false; name.focus(); });


  /* ── попап: любая кнопка «Обсудить…» открывает форму поверх страницы ── */
  const modal = $('#brief-modal'), slot = modal && $('.brief-slot', modal);
  if (modal && slot) {
    const home = form.parentElement === slot ? null : document.createComment('brief');
    if (home) form.before(home);
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const open = ({kind: k = '', ref: r = ''} = {}) => {
      if (k) { const radio = $$('input[name="kind"]', form).find(x => x.value === k); if (radio) radio.checked = true; }
      if (r) setReference(r);
      save();
      done.hidden = true; form.hidden = false;
      if (home) slot.append(form, done);
      root.classList.add('modal-open');
      modal.showModal();
      modal.scrollTop = 0;
      if (finePointer) name.focus({preventScroll: true});
    };
    modal.addEventListener('close', () => {
      root.classList.remove('modal-open');
      if (home) home.after(form, done);
    });
    $('.brief-close', modal).addEventListener('click', () => modal.close());
    modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
    addEventListener('click', e => {
      const a = e.target.closest('a[data-contact], a[href*="#contact"]');
      if (!a) return;
      let url;
      try { url = new URL(a.getAttribute('href'), location.href); } catch { return; }
      if (url.origin !== location.origin || url.hash !== '#contact') return;
      e.preventDefault(); e.stopPropagation();
      const menu = $('#menu');
      if (menu && menu.open) $('.menu-close', menu)?.click();
      open({kind: a.dataset.kind || url.searchParams.get('kind') || '', ref: url.searchParams.get('ref') || ''});
    }, true);
  }
}
})();
