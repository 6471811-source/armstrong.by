// Форма заявки, кнопки мессенджеров, меню и нижняя панель — общие для главной и медицинской страницы
import { CONFIG } from './config.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

export function initForm({ short, calc }) {
const A = $('#ask'), val = k => A.elements[k].value.trim();
const shortText = () => ['Здравствуйте! Нужна цена на потолок Армстронг.', short(), val('name') && 'Имя: ' + val('name'), val('phone') && 'Телефон: ' + val('phone')].filter(Boolean).join('\n');
const fullText = () => [shortText(), val('message'), calc() && '\n' + calc()].filter(Boolean).join('\n');
const goUrl = { viber: () => `viber://chat?number=${encodeURIComponent(CONFIG.phone)}&draft=${encodeURIComponent(shortText())}`,
  tg: () => (CONFIG.telegram ? `https://t.me/${CONFIG.telegram}` : `https://t.me/${CONFIG.phone}`) + `?text=${encodeURIComponent(shortText())}`,
  mail: () => `mailto:${CONFIG.email}?subject=${encodeURIComponent('Заявка с сайта Armstrong.by')}&body=${encodeURIComponent(shortText())}` };
document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (!a) return; a.href = goUrl[a.dataset.go]();
  if (a.closest('#ask')) navigator.clipboard?.writeText(fullText()).then(() => { $('#dirH').textContent = 'Полный расчёт скопирован. Если поле сообщения пустое, вставьте его.'; }).catch(() => {}); }, true);
A.oninput = e => { e.target.removeAttribute('aria-invalid'); $('#askErr').hidden = true; };
A.onsubmit = async e => {
  e.preventDefault(); const f = A.elements, er = $('#askErr'), ok = $('#askOk'), bt = $('#askBtn'); if (bt.disabled) return;
  const digits = f.phone.value.replace(/\D/g, '').length;
  const bad = [[f.name, !val('name'), 'Укажите имя.'], [f.phone, digits < 9 || digits > 15, 'Проверьте номер телефона.'], [f.consent, !f.consent.checked, 'Нужно согласие на обработку данных.']];
  bad.forEach(([i, b]) => i.setAttribute('aria-invalid', b)); const errs = bad.filter(x => x[1]); ok.hidden = true; er.hidden = !errs.length;
  if (errs.length) { er.textContent = errs.map(x => x[2]).join(' '); errs[0][0].focus(); return; }
  f.calc.value = calc(); bt.disabled = true; bt.textContent = 'Отправляем';
  try {
    const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(A)).toString(), signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(r.status);
    ok.hidden = false; A.elements.message.value = ''; $('#dirT').textContent = 'Хотите быстрее? Продублируйте в мессенджер:';
  } catch (err) {
    er.textContent = 'Не удалось подтвердить отправку. Нажмите Viber, Telegram или «Почта» ниже: текст заявки уже готов.'; er.hidden = false; $('.direct').classList.add('now');
  }
  bt.disabled = false; bt.textContent = 'Отправить заявку';
};
new IntersectionObserver(e => $('#mbar').classList.toggle('off', e[0].isIntersecting), { rootMargin: '0px 0px -25% 0px' }).observe($('#zayavka'));
const nav = $('#nav'), bg = $('.burger'), tog = v => { nav.classList.toggle('open', v); bg.setAttribute('aria-expanded', v); bg.textContent = v ? 'Закрыть' : 'Меню'; };
bg.onclick = () => tog(!nav.classList.contains('open')); nav.onclick = () => tog(false);
addEventListener('keydown', e => { if (e.key === 'Escape') tog(false); });

const links = () => $$('[data-go]').forEach(a => { a.href = goUrl[a.dataset.go](); if (a.dataset.go === 'tg') { a.target = '_blank'; a.rel = 'noopener'; } });
return { links };
}
