import { initForm } from './form.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

// Помещения и рекомендации. no: подвесной потолок без герметизации не допускается (постановление №130, п. 42)
const ROOMS = [
  { n: 'Смотровая, кабинет врача', t: 'Bioguard Plain 90 RH, 12 мм', p: 'Гладкую плиту легко протереть, стыки держат клипсы. Кромка Board, профиль Т-24.', img: 'r-bioguard.jpg' },
  { n: 'Процедурная, перевязочная', t: 'Bioguard Plain 90 RH, 12 мм', p: 'Регулярная обработка дезсредствами покрытию не вредит. Если по проекту помещение асептическое, действуют правила последнего пункта.', img: 'r-bioguard.jpg' },
  { n: 'Палата', t: 'Bioguard Plain, 15 мм', p: 'Плита толще и лучше держит звук: 35 дБ против 31. Меньше слышно коридор и соседей. Формат 1200×600.', img: 'objects/bioguard-2.webp', cap: 'ванная комната в клинике' },
  { n: 'Лаборатория', t: 'Bioguard Plain, 12 или 15 мм', p: 'Плита соответствует классу чистоты ISO 5. Класс всего помещения зависит ещё от вентиляции, швов и светильников.', img: 'r-bioguard.jpg' },
  { n: 'Регистратура, холл, коридор', t: 'Bioguard Plain 90 RH, 12 мм', p: 'Здесь большой поток людей, и потолок тоже моют. На путях эвакуации сначала проверьте пожарные требования проекта.', img: 'clinic.webp' },
  { n: 'Администрация, бухгалтерия', t: 'Retail или Bioguard', p: 'Retail подходит, если проект не требует мыть и дезинфицировать потолок. Если требует, берите Bioguard.', img: 'r-retail.jpg', alt: 'retail' },
  { n: 'Операционная, реанимация, родзал, инфекционное', t: 'Обычный подвесной потолок нельзя', p: 'Подвесной потолок не допускается, если пространство над ним не герметично. То же для туберкулёзных отделений и асептических помещений. Начните с проекта, мы поможем с материалами.', no: true }
];
let cur = 0;
$('#rooms').innerHTML = ROOMS.map((r, i) => `<button type="button" data-i="${i}">${r.n}</button>`).join('');
function pick(i) {
  cur = i; const r = ROOMS[i];
  $$('#rooms button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('#room').className = 'rr' + (r.no ? ' no' : '');
  $('#room').innerHTML = `<div><h3>${r.t.replace(/ мм/g, '\u00a0мм')}</h3><p>${r.p}</p>${r.cap ? `<p class="cap">На фото: ${r.cap}</p>` : ''}<div class="btns">${r.no ? '' : `<a class="pill" href="index.html?plita=bioguard#konfigurator">Bioguard в 3D</a>`}${r.alt ? '<a class="pill" href="index.html?plita=retail#konfigurator">Retail в 3D</a>' : ''}<a class="pill hot" href="#zayavka">Спросить про помещение</a></div></div>${r.img ? `<img src="img/${r.img}" alt="${r.cap ? `Потолок Bioguard, ${r.cap}` : `${r.n}: пример потолка`}" loading="lazy">` : ''}`;
  $('#sum').innerHTML = `<b>${r.n}</b>${r.t}`;
}
$('#rooms').onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); };
const text = () => `Медицинский потолок. Помещение: ${ROOMS[cur].n}. Вариант: ${ROOMS[cur].no ? 'нужна консультация' : ROOMS[cur].t}.`;
pick(0);
initForm({ short: text, calc: text }).links();
