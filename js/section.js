// Разрез узла «плита + профиль» в реальных пропорциях, 1 единица = 1 мм
export function sectionSvg(e) {
  const f = e.sys / 2, h = e.sys === 15 ? 32 : 33, top = e.th - e.drop, X = 47, bev = e.drop * .27;
  const tile = s => { const p = (x, y) => `${(s * x).toFixed(1)} ${(-y).toFixed(1)}`, i = f + .7;
    return e.drop ? `M${p(X, top)}L${p(2.5, top)}L${p(2.5, 0)}L${p(i, 0)}L${p(i + bev, -e.drop)}L${p(X, -e.drop)}Z` : `M${p(X, top)}L${p(2.5, top)}L${p(2.5, 0)}L${p(X, 0)}Z`; };
  const y = e.drop + 7, dim = `<path class="d" d="M${-f} ${y - 2.5}v5M${f} ${y - 2.5}v5M${-f} ${y}h${2 * f}"/><text x="0" y="${y + 9}">${e.sys} мм</text>`;
  const dd = e.drop ? `<path class="d" d="M${X + 1} 0h6M${X + 1} ${e.drop}h6M${X + 4} 0v${e.drop}"/><text x="${X + 5}" y="${e.drop + 9}" class="e">${String(e.drop).replace('.', ',')} мм</text>` : '';
  return `<svg viewBox="-56 -38 116 64" role="img" aria-label="Разрез: кромка ${e.name} на профиле Т-${e.sys}"><path class="w" d="${tile(1)}${tile(-1)}"/><path class="p" d="M${-f} 0h${f - .6}V${-(h - 9)}h-2.4v-9h6v9H.6V0h${f - .6}v1.3H${-f}z"/>${dim}${dd}</svg>`;
}
