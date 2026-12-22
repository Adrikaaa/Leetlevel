// Draws the small picture that goes with a question's first example.
const Pictures = (() => {
  const INK = '#2a0f2f', BOX = '#ecd4f5', HI = '#ffd84d', EDGE = '#35143a', WATER = '#8fd3ff', MINT = '#6fe0c0';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const rect = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${EDGE}" stroke-width="3" ${more}/>`;
  const text = (x, y, s, size = 17, anchor = 'middle', fill = INK) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="700">${esc(s)}</text>`;
  const isHi = (p, i) => (p.hi || []).includes(i);
  // Arrow from one point to another, stopping short of the shapes at both ends.
  function line(a, b, { gap = 24, dir = false, color = EDGE, width = 3 } = {}) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
    const x1 = a[0] + ux * gap, y1 = a[1] + uy * gap, x2 = b[0] - ux * (gap + (dir ? 6 : 0)), y2 = b[1] - uy * (gap + (dir ? 6 : 0));
    const head = dir ? `<path d="M${x2 + ux * 6} ${y2 + uy * 6} L${x2 - ux * 6 - uy * 7} ${y2 - uy * 6 + ux * 7} L${x2 - ux * 6 + uy * 7} ${y2 - uy * 6 - ux * 7} Z" fill="${color}"/>` : '';
    return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${color}" stroke-width="${width}" fill="none"/>${head}`;
  }

  function boxes(list, x, y, p = {}) {
    const w = Math.max(38, ...list.map((v) => String(v).length * 11 + 14));
    return { w: list.length * w, svg: list.map((v, i) => rect(x + i * w, y, w, 38, isHi(p, i) ? HI : BOX, p.round ? 'rx="19"' : '') + text(x + i * w + w / 2, y + 25, v) + (p.index === undefined ? '' : text(x + i * w + w / 2, y + 56, i + p.index, 13, 'middle', '#7b5c82'))).join('') };
  }

  const DRAW = {
    arr(p) {
      const b = boxes(p.a, 2, 2, p);
      return [b.w + 4, p.index === undefined ? 42 : 62, b.svg];
    },
    rows(p) {
      const left = p.labels ? Math.max(...p.labels.map((s) => s.length)) * 9 + 12 : 2;
      const rows = p.a.map((r, i) => boxes(r, left, 2 + i * 46));
      return [left + Math.max(...rows.map((r) => r.w)) + 2, p.a.length * 46, rows.map((r, i) => (p.labels ? text(0, 27 + i * 46, p.labels[i], 15, 'start') : '') + r.svg).join('')];
    },
    bars(p) {
      const base = p.base || 0, unit = 13, w = 44, top = Math.max(...p.a) - base, h = top * unit;
      let s = '';
      if (p.water) { const [i, j] = p.water, d = Math.min(p.a[i], p.a[j]) * unit; s += `<rect x="${2 + i * w + w / 2}" y="${22 + h - d}" width="${(j - i) * w}" height="${d}" fill="${WATER}"/>`; }
      s += p.a.map((v, i) => { const bh = (v - base) * unit; return rect(2 + i * w + (p.water ? 12 : 0), 22 + h - bh, p.water ? w - 24 : w, bh, isHi(p, i) ? HI : BOX) + text(2 + i * w + w / 2, 16 + h - bh, v, 15); }).join('');
      if (p.box) { const [i, j, v] = p.box; s += `<rect x="${2 + i * w}" y="${22 + h - v * unit}" width="${(j - i + 1) * w}" height="${v * unit}" fill="${HI}" fill-opacity=".75" stroke="${EDGE}" stroke-width="4"/>`; }
      return [p.a.length * w + 4, h + 25, s];
    },
    houses(p) {
      return [p.a.length * 70 + 4, 84, p.a.map((v, i) => { const x = 6 + i * 70; return `<path d="M${x - 2} 32 L${x + 28} 6 L${x + 58} 32 Z" fill="${isHi(p, i) ? '#ff6b6b' : '#c7577a'}" stroke="${EDGE}" stroke-width="3"/>` + rect(x + 4, 32, 48, 48, isHi(p, i) ? HI : BOX) + text(x + 28, 63, v); }).join('')];
    },
    chain(p) {
      const w = Math.max(44, ...p.a.map((v) => String(v).length * 11 + 16)), step = w + 34;
      const mid = (i) => 2 + i * step + w / 2;
      let s = p.a.map((v, i) => rect(2 + i * step, 2, w, 38, isHi(p, i) ? HI : BOX) + text(mid(i), 27, v) + (i ? line([mid(i - 1), 21], [mid(i), 21], { gap: w / 2 + 2, dir: true }) : '')).join('');
      if (p.loop !== undefined) {
        const a = mid(p.a.length - 1), b = mid(p.loop);
        s += `<path d="M${a} 42 V62 H${b} V52" stroke="${EDGE}" stroke-width="3" fill="none"/><path d="M${b} 43 L${b - 7} 54 H${b + 7} Z" fill="${EDGE}"/>`;
      }
      return [p.a.length * step - 30, p.loop === undefined ? 42 : 66, s];
    },
    grid(p) {
      const n = 38;
      const fill = { '#': EDGE, S: MINT, E: HI, Q: HI, '.': BOX };
      return [p.g[0].length * n + 4, p.g.length * n + 4, p.g.map((row, y) => [...row].map((c, x) => rect(2 + x * n, 2 + y * n, n, n, fill[c]) + ('SEQ'.includes(c) ? text(2 + x * n + n / 2, 27 + y * n, c) : '')).join('')).join('')];
    },
    tree(p) {
      const W = 300, at = (i) => { const d = Math.floor(Math.log2(i + 1)); const k = i + 1 - 2 ** d; return [(W * (k + 0.5)) / 2 ** d, 24 + d * 62]; };
      const nodes = p.a.map((v, i) => [v, i]).filter(([v]) => v !== null);
      return [W, 176, nodes.map(([, i]) => (i ? line(at((i - 1) >> 1), at(i), { gap: 20 }) : '')).join('') + nodes.map(([v, i]) => { const [x, y] = at(i); return `<circle cx="${x}" cy="${y}" r="20" fill="${BOX}" stroke="${EDGE}" stroke-width="3"/>` + text(x, y + 6, v); }).join('')];
    },
    net(p) {
      const n = p.n.length, R = n > 3 ? 74 : 66, cx = 112, cy = R + 26;
      const at = (i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [cx + R * 1.15 * Math.cos(a), cy + R * Math.sin(a)]; };
      const links = p.e.map(([a, b, label], i) => {
        const A = at(a), B = at(b), hot = p.hiEdge === i;
        const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        const out = Math.hypot(m[0] - cx, m[1] - cy) || 1;
        return line(A, B, { gap: 25, dir: p.dir, color: hot ? '#d6336c' : EDGE, width: hot ? 6 : 3 }) + (label ? text(m[0] + ((m[0] - cx) / out) * 20, m[1] + ((m[1] - cy) / out) * 20 + 5, label, 15) : '');
      }).join('');
      return [224, cy + R + 26, links + p.n.map((v, i) => { const [x, y] = at(i); return `<circle cx="${x}" cy="${y}" r="23" fill="${isHi(p, i) ? HI : BOX}" stroke="${EDGE}" stroke-width="3"/>` + text(x, y + 6, v); }).join('')];
    },
    spans(p) {
      const lo = Math.min(...p.a.map((s) => s[0])), hi = Math.max(...p.a.map((s) => s[1])), u = 40, H = p.a.length * 32;
      let s = '';
      for (let t = lo; t <= hi; t++) s += `<path d="M${14 + (t - lo) * u} 0 V${H}" stroke="#d9c2e0" stroke-width="2"/>` + text(14 + (t - lo) * u, H + 18, t, 14);
      s += p.a.map(([a, b], i) => rect(14 + (a - lo) * u, 4 + i * 32, (b - a) * u, 24, isHi(p, i) ? HI : BOX)).join('');
      return [(hi - lo) * u + 30, H + 24, s];
    },
    stairs(p) {
      const w = 46, h = 26;
      return [(p.n + 1) * w, p.n * h + 34, Array.from({ length: p.n }, (_, i) => rect(w * (i + 1) - 2, 32 + (p.n - 1 - i) * h, w, (i + 1) * h, i === p.n - 1 ? HI : BOX) + text(w * (i + 1) + w / 2 - 2, 26 + (p.n - 1 - i) * h, i + 1, 15)).join('')];
    },
  };

  function draw(p) {
    const [w, h, svg] = DRAW[p.t](p);
    return `<figure class="pic"><svg viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" role="img" aria-label="Picture of the first example">${svg}</svg>${p.note ? `<figcaption>${esc(p.note)}</figcaption>` : ''}</figure>`;
  }
  return { draw };
})();
