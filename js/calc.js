// Расчёт потолка Армстронг. Правила перенесены из калькулятора CRM (прямоугольная комната, обычный каркас).
export const CELL = 600, MAIN = 3600, HANG_STEP = 1200, HANG_WALL = 300;
const EPS = 0.5;

function build(L, W, big, phase) {
  const nX = Math.ceil(L / CELL), nY = Math.ceil(W / CELL);
  const xS = -(nX * CELL - L) / 2;
  const yS = big ? -(Math.ceil(W / 1200) * 1200 - W) / 2 : -(nY * CELL - W) / 2;

  const vX = [];
  for (let j = -1; j <= nX + 1; j++) vX.push(xS + j * CELL);
  const xIn = vX.filter(x => x > 1 && x < L - 1);

  const kMin = Math.floor(-yS / CELL) - 1, kMax = Math.ceil((W - yS) / CELL) + 1;
  const beamsAll = [], teas = [];
  for (let k = kMin; k <= kMax; k++) {
    const y = yS + k * CELL, m = ((k % 2) + 2) % 2;
    if (phase === 1 ? m === 0 : m === 1) beamsAll.push(y); else if (!big) teas.push(y);
  }
  const inside = y => y > 1 && y < W - 1;
  const beams = beamsAll.filter(inside);

  const segs = []; // {t, x0,y0,x1,y1}
  beams.forEach(y => segs.push({ t: 3600, x0: 0, y0: y, x1: L, y1: y }));
  if (!big) teas.filter(inside).forEach(y => {
    for (let j = 0; j < vX.length - 1; j++) {
      const a = Math.max(0, vX[j]), b = Math.min(L, vX[j + 1]);
      if (b - a >= EPS) segs.push({ t: 600, x0: a, y0: y, x1: b, y1: y });
    }
  });
  const edges = [0, ...beams, W];
  for (let i = 0; i < edges.length - 1; i++) {
    const h = edges[i + 1] - edges[i];
    if (h <= EPS) continue;
    const t = big ? 1200 : (h <= 600 + 1e-6 ? 600 : 1200);
    xIn.forEach(x => segs.push({ t, x0: x, y0: edges[i], x1: x, y1: edges[i + 1] }));
  }

  // Плиты, обрезанные по стенам
  const tiles = [], rows = [];
  if (big) {
    const bl = [...beamsAll].sort((a, b) => a - b);
    if (bl.length) { bl.unshift(bl[0] - 1200); bl.push(bl[bl.length - 1] + 1200); }
    for (let r = 0; r < bl.length - 1; r++) rows.push([bl[r], bl[r + 1]]);
  } else for (let k = kMin; k < kMax; k++) rows.push([yS + k * CELL, yS + (k + 1) * CELL]);
  let sum = 0;
  rows.forEach(([ya, yb], r) => {
    const y0 = Math.max(0, ya), y1 = Math.min(W, yb);
    if (y1 - y0 <= EPS) return;
    for (let j = 0; j < vX.length - 1; j++) {
      const x0 = Math.max(0, vX[j]), x1 = Math.min(L, vX[j + 1]);
      if (x1 - x0 <= EPS) continue;
      const frac = ((x1 - x0) * (y1 - y0)) / (CELL * (yb - ya));
      // доля плиты считается по точкам 6×12 — точно так же, как в CRM
      let nx = 0, ny = 0;
      for (let a = 0; a < 6; a++) { const x = vX[j] + (a + .5) * 100; if (x >= 0 && x <= L) nx++; }
      for (let b = 0; b < 12; b++) { const y = ya + (b + .5) * (yb - ya) / 12; if (y >= 0 && y <= W) ny++; }
      if (nx * ny) sum += nx * ny / 72 <= 0.5 + 1e-9 ? 0.5 : 1;
      tiles.push({ x0, y0, x1, y1, i: j, r, full: frac > 0.999 });
    }
  });
  const count = t => segs.filter(s => s.t === t).length;
  return { L, W, big, beams, segs, tiles, n3600: beams.length, n1200: count(1200), n600: count(600),
    nTiles: big ? Math.ceil(sum - 1e-9) : nX * nY };
}

// Светильники 600×600: один вместо плиты примерно на 5 м², симметрично от центра
export function lamps(lay) {
  const full = lay.tiles.filter(t => t.full);
  if (lay.big || !full.length) return [];
  const cols = [...new Set(full.map(t => t.i))], rows = [...new Set(full.map(t => t.r))];
  const target = Math.max(1, Math.round(lay.L * lay.W / 5e6));
  const variants = N => {
    const out = [];
    for (let n = 1; n <= N; n++) for (let s = n === 1 ? 1 : 2; s <= N; s++) {
      const free = N - 1 - s * (n - 1);
      if (free < 0) break;
      if (free % 2) { if (n === 1) out.push({ n, s: N, a: Math.floor(free / 2) }); continue; }
      out.push({ n, s: n === 1 ? N : s, a: free / 2 });
      if (n === 1) break;
    }
    return out;
  };
  let best = null;
  for (const c of variants(cols.length)) for (const r of variants(rows.length)) {
    const cnt = Math.abs(c.n * r.n - target) / target;
    const edge = v => Math.abs(v.a - (v.s - 1) / 2) / v.s;
    const sq = Math.abs(Math.log((lay.L / c.n) / (lay.W / r.n)));
    const score = cnt * 3 + edge(c) + edge(r) + sq * 0.7;
    if (!best || score < best.score) best = { score, c, r };
  }
  const set = new Set();
  for (let a = 0; a < best.c.n; a++) for (let b = 0; b < best.r.n; b++)
    set.add(cols[best.c.a + a * best.c.s] + '_' + rows[best.r.a + b * best.r.s]);
  return full.filter(t => set.has(t.i + '_' + t.r));
}

function hangerKit(h, n) {
  if (h < 500) return [['Европодвес 500 мм', n]];
  const [hook, loop, k] = h < 700 ? [250, 350, 1] : h < 1000 ? [500, 500, 1] : h < 1300 ? [350, 1000, 1]
    : h < 1500 ? [500, 1000, 1] : h < 2000 ? [1000, 1000, 1] : h < 2500 ? [500, 1000, 2] : [1000, 1000, 2];
  return [[`Тяга-крюк ${hook} мм`, n], [`Тяга-петля ${loop} мм`, n * k], ['Пружина европодвеса', n * k]];
}

export function calculate({ L, W, big = false, drop = 300, light = true }) {
  if (L < W) [L, W] = [W, L];
  const a = build(L, W, big, 0), b = build(L, W, big, 1);
  const lay = b.n3600 < a.n3600 ? b : a;
  const pos = [];
  if (L <= 2 * HANG_WALL) pos.push(L / 2);
  else {
    pos.push(HANG_WALL);
    for (let x = HANG_WALL + HANG_STEP; x <= L - HANG_WALL; x += HANG_STEP) pos.push(x);
    if (L - HANG_WALL - pos[pos.length - 1] > 50) pos.push(L - HANG_WALL);
  }
  const lampTiles = light ? lamps(lay) : [];
  const per = 2 * (L + W), hang = lay.beams.length * pos.length;
  return { ...lay, pos, lampTiles, area: L * W / 1e6, per, hang,
    pieces: { tile: lay.nTiles - lampTiles.length, lamp: lampTiles.length,
      main: Math.ceil(lay.beams.length * L / MAIN - 1e-9), t1200: lay.n1200, t600: lay.n600,
      angle: Math.ceil(per / 3000), hang, dowel: Math.ceil(per / 300) },
    kit: hangerKit(drop, hang) };
}
