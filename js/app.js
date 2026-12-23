import { calculate } from './calc.js';
import { TILES, COLORS, EDGES } from './data.js';
import { OBJECTS } from './objects.js';
import { CONFIG } from './config.js';
import { initForm } from './form.js';
import { sectionSvg } from './section.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const S = { tile: 'bajkal', edge: 'B', color: 'black', L: 6000, W: 4000, big: false, drop: 300, light: true, view: 'below' };
let scene = null, C = null, edge3d = null;
const tile = () => TILES.find(t => t.id === S.tile), color = () => COLORS.find(c => c.id === S.color);
const edge = () => EDGES[S.edge], vari = () => tile().v[S.edge][+S.big] || tile().v[S.edge][0];
const title = () => tile().name + (Object.keys(tile().v).length > 1 ? ' ' + edge().name : '');
const n1 = v => v.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
const low = c => c.name.startsWith('RAL') ? c.name : c.name.toLowerCase();
const size = (L, W) => `${L} × ${W} мм`;

const LIST = OBJECTS.filter(o => o.kind === 'real' || CONFIG.showExamples).sort((a, b) => (b.kind === 'real') - (a.kind === 'real'));
const count = id => LIST.filter(o => o.tile === id).length;

/* ---------- плиты ---------- */
const USES = [['all', 'Все'], ['office', 'Офис'], ['shop', 'Магазин'], ['med', 'Медицина'], ['wet', 'Влажность 95%+'], ['quiet', 'Акустика'], ['fire', 'Негорючие']];
$('#uses').innerHTML = USES.map(([k, n], i) => `<button type="button" data-u="${k}" aria-pressed="${!i}">${n}</button>`).join('');
$('#uses').onclick = e => { const b = e.target.closest('button'); if (!b) return;
  $$('#uses button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const u = b.dataset.u; $$('.t').forEach((el, i) => el.classList.toggle('off', u !== 'all' && !TILES[i].use.includes(u)));
  if (u !== 'all' && !tile().use.includes(u)) set({ tile: TILES.find(t => t.use.includes(u)).id }); };
$('#tiles').innerHTML = TILES.map(t => `<button type="button" class="t" data-t="${t.id}"><img src="img/t-${t.id}.jpg" width="600" height="600" alt="Фактура плиты ${t.name}" loading="lazy"><b>${t.name}</b><i>${t.tag}</i></button>`).join('')
  + '<a class="tl" href="medical.html"><b>Потолки для клиник</b><span>Bioguard или Retail: микробиология, дезсредства, документы</span><svg aria-hidden="true"><use href="#arr"/></svg></a>';
$('#tiles').onclick = e => { const b = e.target.closest('.t'); if (!b) return; set({ tile: b.dataset.t });
  if (innerWidth < 1001) $('#detail').scrollIntoView({ block: 'start' }); };
$('#tileSel').innerHTML = TILES.map(t => `<option value="${t.id}">${t.name}</option>`).join('');

function drawDetail() {
  const t = tile(), [a, b] = t.v[S.edge], ks = Object.keys(t.v);
  const both = (k, u) => b && b[k] !== a[k] ? `${a[k]}${u} (1200×600: ${b[k]}${u})` : a[k] + u;
  const rows = [['Формат, мм', b ? '600×600, 1200×600' : '600×600'], ['Толщина', both('th', ' мм')], ['Профиль', 'Т-' + edge().sys], ['Влажность до', both('rh', '%')],
    ['Звукопоглощение αw', t.aw], ['Звукоизоляция', both('db', ' дБ')], ['Светоотражение', t.lr + '%'], ['Пожарный класс', t.fire || 'Г1 В1 Д1 Т1']];
  const pick = ks.length > 1 ? `<div class="ed"><span>Кромка</span><div class="chips">${ks.map(k => `<button type="button" data-e="${k}" aria-pressed="${k === S.edge}">${EDGES[k].name}</button>`).join('')}</div></div>` : `<p class="ed">Кромка ${edge().name}</p>`;
  $('#detail').innerHTML = `<div class="d1"><h3>${t.name}</h3><p>${t.text}</p>${pick}<a class="pill hot" href="#konfigurator">Собрать с этой плитой</a>${t.clip ? '<a class="pill" href="medical.html">Документы и дезсредства</a>' : ''}${count(t.id) ? `<button class="pill" type="button" data-obj="${t.id}">Объекты с этой плитой: ${count(t.id)}</button>` : ''}</div>
  <dl class="d2">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
  <div class="d3"><img src="img/r-${t.id}.jpg" width="752" height="742" alt="Интерьер с потолком из плит ${t.name}"><span>${t.name} в интерьере, фото из каталога</span></div>`;
}

/* ---------- цвета ---------- */
const RAL = COLORS.filter(c => c.ral), BASE = COLORS.filter(c => !c.ral);
let ralNow = RAL[0].id;
const ink = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.css.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 < 125 ? '#fff' : '#141618'; };
const sw = c => `<button type="button" class="sw" data-c="${c.id}" style="--c:${c.css}" title="${c.name}" aria-label="Профиль: ${c.name}"></button>`;
$$('.swset').forEach(el => { el.innerHTML = BASE.map(sw).join('') + (el.dataset.colors === 'full' ? `<span class="ral-l">RAL, порошковая покраска</span>${RAL.map(sw).join('')}` : '<button type="button" class="sw ral-n" data-next aria-label="Профиль: следующий яркий цвет RAL">RAL</button>'); });
$('#cols').innerHTML = BASE.map(c => `<button type="button" data-c="${c.id}" style="--c:${c.css};--t:${ink(c)}"><b>${c.name}</b><span>${c.t15 ? 'Т-15 со склада, Т-24 под заказ' : 'Т-24 и Т-15'}</span></button>`).join('')
  + `<div class="ral"><button type="button" data-next><b id="ralT"></b><span>Порошковая покраска в любой RAL. Нажмите, чтобы сменить цвет</span></button><div class="ral-d">${RAL.map(sw).join('')}</div></div>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-c],[data-next]'); if (!b) return;
  if (b.dataset.c) return set({ color: b.dataset.c });
  const i = RAL.findIndex(c => c.id === S.color); set({ color: i < 0 ? ralNow : RAL[(i + 1) % RAL.length].id }); });
function drawColor() {
  const c = color(), root = document.documentElement.style; if (c.ral) ralNow = c.id;
  const r = COLORS.find(x => x.id === ralNow); root.setProperty('--prof', c.css); root.setProperty('--ral', r.css); root.setProperty('--ral-t', ink(r));
  $$('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c.id)); $$('[data-next]').forEach(b => b.setAttribute('aria-pressed', !!c.ral));
  $('#ralT').textContent = r.name; $('#profCap').textContent = `Профиль Т-24, ${low(c)}. Визуализация${c.ral ? ', оттенок сверяйте по вееру RAL' : ''}`;
  $('#colName').textContent = c.name + (c.ral ? ': порошковая покраска под заказ' : c.t15 && edge().sys === 24 ? ': для Т-24 под заказ' : '');
}

/* ---------- план ---------- */
function planSvg(c, layers) {
  const p = Math.max(c.L, c.W) * .012, w = Math.max(24, c.L * .005), l = new Set(c.lampTiles);
  const line = (s, k) => `<line x1="${s.x0}" y1="${s.y0}" x2="${s.x1}" y2="${s.y1}" stroke="${k}" stroke-width="${w}"/>`;
  const segs = (t, k) => c.segs.filter(s => s.t === t).map(s => line(s, k)).join('');
  const T = c.tiles.map(t => `<rect x="${t.x0}" y="${t.y0}" width="${t.x1 - t.x0}" height="${t.y1 - t.y0}" fill="${l.has(t) ? '#f2c200' : layers ? '#fff' : '#fff'}"/>`).join('');
  const hang = c.beams.map(y => c.pos.map(x => `<circle cx="${x}" cy="${y}" r="${w * 2.1}" fill="#1f5fd6"/>`).join('')).join('');
  const g = (i, s) => layers ? `<g class="lay" data-l="${i}">${s}</g>` : s;
  const fs = Math.max(c.L, c.W) * (innerWidth < 760 ? .042 : .027);
  return `<svg viewBox="${-p * 6} ${-p * 6} ${c.L + p * 12} ${c.W + p * 7}" role="img" aria-label="План раскладки ${size(c.L, c.W)}">
  ${layers ? `<rect width="${c.L}" height="${c.W}" fill="#dfe3e2"/>` : ''}${g(5, T)}${g(4, segs(600, '#2f8f4e') + segs(1200, '#2f8f4e'))}${g(3, segs(3600, '#c4322a'))}${g(2, hang)}
  ${g(1, `<rect x="${-w / 2}" y="${-w / 2}" width="${c.L + w}" height="${c.W + w}" fill="none" stroke="#141618" stroke-width="${w * 1.6}"/>`)}
  <text x="${c.L / 2}" y="${-p * 1.8}" text-anchor="middle" font-size="${fs}" font-weight="600">${c.L} мм</text><text transform="translate(${-p * 1.8} ${c.W / 2}) rotate(-90)" text-anchor="middle" font-size="${fs}" font-weight="600">${c.W} мм</text></svg>`;
}

const LEG = `<ul class="leg"><li style="--k:#c4322a">Несущий 3600</li><li style="--k:#2f8f4e">Поперечный</li><li style="--k:#1f5fd6" class="o">Подвес</li><li style="--k:#f2c200" class="o">Светильник</li></ul>`;

/* ---------- расчёт ---------- */
function specRows() {
  const p = C.pieces, t = tile(), col = low(color()), a = S.big ? .72 : .36, th = vari().th, T = 'Т-профиль ' + edge().sys;
  return [[`Плита ${title()}`, `${S.big ? '1200×600' : '600×600'}×${th} мм`, `${p.tile} шт. / ${n1(p.tile * a)} м²`],
    p.lamp && ['Светильник 600×600', 'встаёт вместо плиты', p.lamp + ' шт.'],
    [T + ', 3600 мм', `несущий, ${col}`, p.main + ' шт.'],
    p.t1200 && [T + ', 1200 мм', `поперечный, ${col}`, p.t1200 + ' шт.'],
    p.t600 && [T + ', 600 мм', `поперечный, ${col}`, p.t600 + ' шт.'],
    t.clip && ['Фиксирующая клипса', 'держит плиту при влажной уборке', p.tile * (S.big ? 3 : 2) + ' шт.'],
    ['Уголок пристенный 19×19, 3000 мм', col, p.angle + ' шт.'],
    ...C.kit.map(([n, q]) => [n, 'подвес', q + ' шт.']),
    ['Анкерный болт с полукольцом М8×40', 'крепление подвеса', p.hang + ' шт.'],
    ['Дюбель-гвоздь 6×40', 'крепление уголка', '≈ ' + p.dowel + ' шт.']].filter(Boolean);
}
function drawSpec() {
  $('#spec').innerHTML = specRows().map(([a, b, c]) => `<tr><td>${a}<small>${b}</small></td><td>${c}</td></tr>`).join('');
  $('#specT').textContent = `${size(C.L, C.W)}, ${n1(C.area)} м²`;
  $('#specS').textContent = `${title()}, профиль Т-${edge().sys}, ${low(color())}. Расчёт без запаса на бой и сложную подрезку.`;
  const p = C.pieces;
  $('#quickOut').innerHTML = [['Площадь', n1(C.area) + ' м²'], ['Плиты', p.tile + ' шт.'], ['Профиль', p.main + p.t1200 + p.t600 + ' шт.'], ['Подвесы', p.hang + ' шт.']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#sum').innerHTML = `<b>${title()}, профиль Т-${edge().sys}, ${low(color())}</b>${size(C.L, C.W)}, плит ${p.tile} шт. <a class="u" href="#konfigurator">Изменить</a>`;
  $('#lightTxt').textContent = S.big ? 'Светильники: для плиты 1200×600 подберёт менеджер' : `Светильники 600×600${p.lamp ? ', ' + p.lamp + ' шт.' : ''}`;
}

function set(ch) {
  const was = { ...S }; Object.assign(S, ch);
  const t = tile(); if (!t.v[S.edge]) S.edge = 'B'; const hasBig = !!t.v[S.edge][1]; if (!hasBig) S.big = false;
  const geo = !C || ['L', 'W', 'big', 'drop', 'light', 'edge'].some(k => S[k] !== was[k]);
  if (geo) C = calculate(S);
  drawColor();
  $$('.t').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === S.tile));
  if (!$('#detail').firstChild || was.tile !== S.tile || was.edge !== S.edge) drawDetail();
  $('#tileSel').value = S.tile;
  const f = $('#ctrl'); f.elements.big.value = S.big ? '1' : '0'; $$('#ctrl [name=big]')[1].disabled = !hasBig;
  $$('#ctrl [name=edge]').forEach(i => { i.disabled = !t.v[i.value]; i.checked = i.value === S.edge; });
  $('#edgeHint').textContent = Object.keys(t.v).length > 1 ? `${edge().name}: профиль Т-${edge().sys}` : `${t.name} идёт с кромкой Board, профиль Т-24.`;
  if (edge3d) edge3d.setColor(color());
  $('#bigHint').textContent = hasBig ? '' : `${t.name} с этой кромкой: только 600×600.`;
  f.elements.light.disabled = S.big; drawSpec();
  if (geo) $('#view2d').innerHTML = planSvg(C) + LEG;
  if (scene) { scene.setTile(S.tile); scene.setColor(color()); if (geo) scene.rebuild(C, S.drop, edge()); }
}

const num = i => parseFloat(String(i.value).replace(',', '.'));
// final: поле закончили заполнять. Пока человек печатает, ошибку не показываем
function readDims(form, other, final) {
  let ok = true; const v = {};
  for (const k of ['L', 'W']) { const i = form.elements[k]; let x = num(i);
    if (final && x >= 1 && x <= 30) { x *= 1000; i.value = Math.round(x); } // ввели «6» по привычке в метрах
    const good = x >= 1000 && x <= 30000; if (good || final) i.setAttribute('aria-invalid', !good); ok &&= good; v[k] = Math.round(x); }
  if (form.id === 'ctrl' && (ok || final)) $('#dimErr').hidden = ok;
  if (!ok) return false;
  for (const k of ['L', 'W']) { other.elements[k].value = v[k]; other.elements[k].setAttribute('aria-invalid', false); } $('#dimErr').hidden = true;
  set(v); return true;
}
let tm; const later = fn => { clearTimeout(tm); tm = setTimeout(fn, 250); };
const F = $('#ctrl'), Q = $('#quick');
Q.oninput = () => later(() => readDims(Q, F));
Q.onchange = () => { clearTimeout(tm); readDims(Q, F, true); };
Q.onsubmit = e => { e.preventDefault(); if (readDims(Q, F, true)) $('#konfigurator').scrollIntoView(); };
F.onsubmit = e => e.preventDefault();
F.addEventListener('change', e => { if (e.target.name === 'L' || e.target.name === 'W') { clearTimeout(tm); readDims(F, Q, true); } });
F.oninput = e => { const n = e.target.name;
  if (n === 'L' || n === 'W') later(() => readDims(F, Q));
  if (n === 'tile') set({ tile: e.target.value });
  if (n === 'edge') set({ edge: e.target.value });
  if (n === 'big') set({ big: e.target.value === '1' });
  if (n === 'light') set({ light: e.target.checked });
  if (n === 'drop') { const v = num(e.target), good = v >= 120 && v <= 3000; e.target.setAttribute('aria-invalid', !good); if (good) later(() => set({ drop: Math.round(v) })); } };

/* ---------- 3D ---------- */
function setView(v) { S.view = v; $$('.vtabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  $('#view2d').hidden = v !== 'plan'; $('#view3d').hidden = v === 'plan'; $('.vzoom').hidden = v === 'plan' || !scene;
  if (scene && v !== 'plan') scene.goView(v); }
$('.vtabs').onclick = e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); };
$('#dims').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); scene?.setDims(on); };
$('#replay').onclick = () => scene?.play(); $('#zin').onclick = () => scene?.zoom(.8); $('#zout').onclick = () => scene?.zoom(1.25);
$('.vzoom').hidden = true;
async function load3d() {
  try {
    const [{ createScene }] = await Promise.all([import('./scene.js'), document.fonts?.load('600 44px "Golos Text"', '0123 мм').catch(() => {})]);
    const s = createScene($('#view3d')); s.setTile(S.tile); s.setColor(color()); s.rebuild(C, S.drop, edge()); scene = s;
    $('#vload').remove(); setView(S.view);
  } catch (err) { console.warn('3D недоступно', err); $('#vload').textContent = 'Браузер не поддерживает 3D. Посмотрите раскладку на плане.'; setView('plan'); }
}
const io = new IntersectionObserver(e => { if (e.at(-1).isIntersecting) { io.disconnect(); load3d(); } }, { rootMargin: '500px' });

/* ---------- кромки ---------- */
let E = 'T24';
$('#edges').innerHTML = Object.entries(EDGES).map(([k, e]) => `<button type="button" data-k="${k}">${sectionSvg(e)}<b>${e.name}</b><span>${e.short}</span></button>`).join('');
function pickEdge(k) {
  E = k; const e = EDGES[k], list = TILES.filter(t => t.v[k]).map(t => t.name).join(', ');
  $$('#edges button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  $('#edgeT').innerHTML = `<h3>${e.name}</h3><p>${e.see}</p><p>${e.why}</p><dl class="d2">${[['Профиль', 'Т-' + e.sys], ['Видимая линия', e.sys + ' мм'], ['Высота ступеньки', e.drop ? n1(e.drop) + ' мм' : 'нет'], ['Плиты', list], ['Где ставят', e.use]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><button class="pill hot" type="button" id="edgeGo">Посмотреть на потолке</button>`;
  edge3d?.setEdge(e);
}
$('#edges').onclick = e => { const b = e.target.closest('button'); if (b) pickEdge(b.dataset.k); };
$('#edgeT').onclick = e => { if (e.target.id !== 'edgeGo') return; set({ tile: tile().v[E] ? S.tile : 'retail', edge: E }); setView('below'); $('#konfigurator').scrollIntoView(); };
$('#detail').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; set({ edge: b.dataset.e }); $(`#detail [data-e="${S.edge}"]`).focus(); });
new IntersectionObserver(async (e, ob) => { if (!e.at(-1).isIntersecting) return; ob.disconnect();
  try { const { createEdge } = await import('./edge3d.js'); edge3d = createEdge($('#edge3d'), EDGES[E], color()); $('#eload').remove(); }
  catch (err) { console.warn('3D недоступно', err); $('#eload').textContent = 'Браузер не поддерживает 3D. Разрез каждой кромки показан на схемах.'; } }, { rootMargin: '400px' }).observe($('#edge3d'));
pickEdge(E);

/* ---------- объекты ---------- */
const KIND = { real: 'Наш объект', catalog: 'Фото из каталога', render: 'Визуализация' };
const nameOf = id => TILES.find(t => t.id === id).name;
let filt = 'all', shots = [], cur = 0;
const picked = () => LIST.filter(o => filt === 'all' || o.tile === filt);
$('#objF').innerHTML = [['all', 'Все', LIST.length], ...TILES.map(t => [t.id, t.name, count(t.id)])].filter(x => x[2]).map(([k, n, q]) => `<button type="button" data-o="${k}">${n} <small>${q}</small></button>`).join('');
function drawObjs(k) {
  filt = k; const L = picked(); $$('#objF button').forEach(b => b.setAttribute('aria-pressed', b.dataset.o === k));
  $('#objs').className = 'objs' + (k === 'all' ? '' : ' few'); $('#objs').style.setProperty('--n', Math.min(L.length, 3));
  $('#objs').innerHTML = L.map((o, i) => `<button type="button" data-i="${i}" class="${o.kind === 'catalog' ? '' : 'wide'}"><img src="${o.photos[0]}" loading="lazy" alt="${o.title}, потолок из плит ${nameOf(o.tile)}"><b>${o.title}</b><span><em>${nameOf(o.tile)}</em><em class="k">${[KIND[o.kind], o.city].filter(Boolean).join(', ')}</em></span></button>`).join('');
}
$('#objF').onclick = e => { const b = e.target.closest('button'); if (b) drawObjs(b.dataset.o); };
$('#detail').addEventListener('click', e => { const b = e.target.closest('[data-obj]'); if (!b) return; drawObjs(b.dataset.obj); $('#objekty').scrollIntoView(); });
const lb = $('#lb');
function shot(n) {
  cur = (n + shots.length) % shots.length; const { o, src, k } = shots[cur];
  $('#lbI').src = src; $('#lbI').alt = `${o.title}, потолок из плит ${nameOf(o.tile)}`; $('#lbT').textContent = o.title;
  $('#lbK').textContent = KIND[o.kind] + (o.photos.length > 1 ? `, фото ${k + 1} из ${o.photos.length}` : '');
  const rows = [['Плита', nameOf(o.tile)], o.edge && ['Кромка', EDGES[o.edge].name], o.kind !== 'catalog' && ['Профиль', COLORS.find(c => c.id === o.color).name], o.city && ['Город', o.city], o.area && ['Площадь', n1(o.area) + ' м²'], o.year && ['Год', o.year], ['Влажность до', TILES.find(t => t.id === o.tile).v[o.edge || 'B'][0].rh + '%'], ['Звукопоглощение αw', TILES.find(t => t.id === o.tile).aw]].filter(Boolean);
  $('#lbD').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#lbP').hidden = $('#lbN').hidden = shots.length < 2;
}
$('#objs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const L = picked(), o = L[b.dataset.i];
  shots = L.flatMap(o => o.photos.map((src, k) => ({ o, src, k }))); shot(shots.findIndex(s => s.o === o)); lb.showModal(); document.documentElement.classList.add('lock'); };
lb.addEventListener('close', () => document.documentElement.classList.remove('lock'));
$('#lbX').onclick = () => lb.close(); $('#lbP').onclick = () => shot(cur - 1); $('#lbN').onclick = () => shot(cur + 1);
lb.onclick = e => { if (e.target === lb) lb.close(); };
lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') shot(cur - 1); if (e.key === 'ArrowRight') shot(cur + 1); });
let tx = 0, ty = 0; const lp = $('.lb-p');
lp.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
lp.addEventListener('touchend', e => { const x = e.changedTouches[0].clientX - tx, y = e.changedTouches[0].clientY - ty; if (shots.length > 1 && Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) shot(cur + (x < 0 ? 1 : -1)); });
function useObj(o) {
  [F, Q].forEach(f => { f.elements.L.value = o.L; f.elements.W.value = o.W; f.elements.L.setAttribute('aria-invalid', false); f.elements.W.setAttribute('aria-invalid', false); }); $('#dimErr').hidden = true;
  set({ tile: o.tile, edge: o.edge || 'B', color: o.color, L: o.L, W: o.W, big: false });
}
$('#lb3').onclick = () => { const { o } = shots[cur]; lb.close(); useObj(o); setView('below'); $('#konfigurator').scrollIntoView(); };
$('#lbA').onclick = () => { const { o } = shots[cur]; lb.close(); useObj(o); };
drawObjs('all');
if (!LIST.length) { $('#objekty').hidden = true; $('#nav [href="#objekty"]').hidden = true; }

/* ---------- монтаж ---------- */
const STEPS = [['Уголок по периметру', 'Отбейте уровень и закрепите уголок дюбелями через 300 мм.'], ['Подвесы', 'Первый в 300 мм от стены, дальше через 1200 мм.'], ['Несущие профили', 'Ряды 3600 мм через 1200 мм, выставьте по уровню.'], ['Поперечные профили', 'Защёлкните 1200 и 600 мм, получатся ячейки 600×600.'], ['Плиты и свет', 'Заведите плиту под углом и опустите на полки. Светильник ставят в ячейку вместо плиты.']];
$('#steps').innerHTML = STEPS.map(([a, b], i) => `<li><button type="button" data-s="${i + 1}"><i>${i + 1}</i><b>${a}</b><span>${b}</span></button></li>`).join('');
$('#mplan').innerHTML = planSvg(calculate({ L: 4800, W: 3600 }), true);
const step = n => { $$('#steps button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === n)); $$('.lay').forEach(g => g.classList.toggle('on', +g.dataset.l <= n)); };
$('#steps').onclick = e => { const b = e.target.closest('button'); if (b) step(+b.dataset.s); }; step(4);

/* ---------- прочее ---------- */
const asText = () => [`Потолок ${size(C.L, C.W)}, ${n1(C.area)} м²`, ...specRows().map(([a, b, c]) => `${a} (${b}): ${c}`)].join('\n');
$('#copy').onclick = async e => { const b = e.currentTarget; let ok = true;
  try { await navigator.clipboard.writeText(asText()); } catch { const t = document.createElement('textarea'); t.value = asText(); document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
  b.textContent = ok ? 'Скопировано' : 'Не удалось скопировать'; setTimeout(() => b.textContent = 'Скопировать расчёт', 2000); };
/* ---------- заявка ---------- */
const withCalc = () => $('#withCalc').checked;
const form = initForm({
  short: () => withCalc() && `${title()} ${S.big ? '1200×600' : '600×600'}, профиль Т-${edge().sys} ${low(color())}, ${size(C.L, C.W)}, плит ${C.pieces.tile} шт.`,
  calc: () => withCalc() ? asText() : '' });

// Ссылка вида ./?plita=bioguard&kromka=T24#konfigurator сразу открывает нужную плиту
const url = new URLSearchParams(location.search), want = TILES.find(t => t.id === url.get('plita'));
set(want ? { tile: want.id, edge: EDGES[url.get('kromka')] ? url.get('kromka') : 'B', color: 'white' } : {});
form.links();
io.observe($('#view3d'));
