// Draws the bedroom. Everything is made of small rectangles on a 320x110 canvas.
const Scene = (() => {
  const canvas = document.getElementById('scene');
  const c = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const r = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const BOOK = { easy: '#6fe0c0', medium: '#ffd84d', hard: '#ff6b6b' };
  const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join() + ')';

  function windowView(late, t) {
    r('#230b28', 126, 9, 74, 52);
    for (let i = 0; i < 6; i++) r(mix([238 - i * 4, 110 + i * 18, 128], [22, 18 + i * 3, 58 + i * 5], Math.min(1, late * 1.6)), 129, 12 + i * 8, 68, 8);
    if (late > 0.35) [[156, 26], [150, 22], [163, 15], [186, 20], [143, 30], [178, 31]].forEach(([x, y], i) => { if ((Math.floor(t * 1.5) + i) % 5) r('#fbf4ff', x, y, 1, 1); });
    const moon = 42 - late * 26;
    r('#fff3c4', 140, moon, 9, 9); r('#fff3c4', 139, moon + 2, 11, 5); r('#e8d394', 143, moon + 3, 2, 2);
    [[129, 14, 12], [143, 22, 10], [153, 11, 14], [167, 19, 9], [176, 13, 12], [188, 24, 9]].forEach(([x, h, w], i) => {
      r('#2c1440', x, 60 - h, w, h);
      for (let y = 62 - h; y < 57; y += 4) for (let k = 2; k < w - 2; k += 4) if ((x * 7 + y * 3 + k + i) % 5 < 3 - late * 1.6) r('#ffd84d', x + k, y, 2, 2);
    });
    r('#8a4a6e', 126, 9, 74, 3); r('#8a4a6e', 126, 58, 74, 4); r('#8a4a6e', 126, 9, 3, 52); r('#8a4a6e', 197, 9, 3, 52); r('#8a4a6e', 162, 9, 2, 50);
    r('#b2688a', 123, 61, 80, 3);
    r('#c7577a', 116, 6, 15, 60); r('#a94468', 121, 6, 3, 60); r('#a94468', 128, 6, 3, 60);
    r('#c7577a', 195, 6, 15, 60); r('#a94468', 199, 6, 3, 60); r('#a94468', 206, 6, 3, 60);
    r('#e9a5bc', 112, 4, 102, 2);
  }

  function room(marks) {
    r('#6b2f6b', 0, 0, 320, 84);
    for (let x = 0; x < 320; x += 16) r('#642a65', x, 0, 8, 84);
    r('#4a1d4c', 0, 80, 320, 4);
    r('#8c4a52', 0, 84, 320, 26);
    for (let y = 84; y < 110; y += 7) r('#7a3d47', 0, y, 320, 1);
    // Bed, always within reach
    r('#4a1d4c', 0, 60, 5, 40); r('#5c2430', 0, 90, 84, 8); r('#5c2430', 80, 74, 5, 27);
    r('#fbf4ff', 5, 76, 76, 14); r('#dcc3e2', 5, 86, 76, 4); r('#fbf4ff', 7, 69, 23, 9); r('#dcc3e2', 7, 76, 23, 2);
    r('#3fa58d', 32, 74, 49, 16); r('#6fe0c0', 32, 74, 49, 3); r('#328874', 44, 77, 3, 13); r('#328874', 62, 77, 3, 13);
    // Week chart on the wall
    r('#fbf4ff', 34, 18, 60, 27); r('#ff6b6b', 34, 18, 60, 6); r('#4a1d4c', 63, 15, 2, 4);
    for (let i = 0; i < 7; i++) {
      const x = 37 + i * 8;
      r('#dcc3e2', x, 30, 6, 7);
      if (marks[i] === true) { r('#3fa58d', x, 30, 6, 7); r('#fbf4ff', x + 1, 33, 2, 2); r('#fbf4ff', x + 3, 31, 2, 3); }
      if (marks[i] === false) { r('#ff6b6b', x + 2, 31, 2, 3); r('#ff6b6b', x + 2, 35, 2, 1); }
    }
    // Shelf and plant
    r('#5c2430', 246, 30, 58, 4); r('#48192a', 246, 34, 58, 1);
    [['#ff6b6b', 5, 15], ['#6fe0c0', 4, 18], ['#ffd84d', 6, 13], ['#fbf4ff', 4, 16], ['#c7577a', 5, 18]].reduce((x, [col, w, h]) => { r(col, x, 30 - h, w, h); r('#00000030', x + w - 1, 30 - h, 1, h); return x + w; }, 250);
    r('#c7577a', 284, 22, 12, 8); r('#a94468', 284, 28, 12, 2); r('#3fa58d', 288, 11, 3, 11); r('#6fe0c0', 282, 13, 6, 4); r('#6fe0c0', 291, 9, 7, 4); r('#3fa58d', 292, 16, 6, 3);
  }

  function desk(books, s, t) {
    r('#3d1524', 124, 80, 166, 3); r('#a85a4a', 122, 74, 170, 6); r('#c77a5c', 122, 74, 170, 2);
    r('#5c2430', 128, 83, 6, 24); r('#5c2430', 280, 83, 6, 24); r('#48192a', 252, 83, 28, 20); r('#c77a5c', 263, 91, 7, 2);
    // Backlog: one book per waiting problem
    books.slice(0, 14).forEach((level, i) => { const x = 255 + ((i * 5) % 4) - 1; r(BOOK[level], x, 70 - i * 4, 25, 4); r('#fbf4ff', x + 22, 71 - i * 4, 3, 2); r('#00000040', x, 73 - i * 4, 25, 1); });
    // Lamp
    r('#ffd84d', 236, 72, 12, 2); r('#ffd84d', 241, 52, 2, 20); r('#ffd84d', 232, 46, 14, 7); r('#fff3c4', 233, 53, 12, 2);
    // Laptop, seen from the side and back
    r('#cbb4d6', 192, 72, 27, 2); r('#efe2f5', 214, 54, 3, 18); r('#6fe0c0', 212, 55, 2, 16);
    // Phone lights up while something is pinging
    const buzz = s.pings && Math.floor(t * 12) % 2 ? 1 : 0;
    r('#230b28', 137 + buzz, 72, 11, 2); if (s.pings) { r('#ffd84d', 138 + buzz, 71, 9, 1); r('#ffd84d', 134, 66, 2, 3); r('#ffd84d', 149, 66, 2, 3); }
    // Chai
    r('#fbf4ff', 223, 67, 8, 7); r('#fbf4ff', 231, 69, 2, 3); r('#b06a3b', 224, 67, 6, 1);
    const w = Math.floor(t * 2) % 2; r('#fbf4ff70', 225 + w, 61, 1, 4); r('#fbf4ff70', 228 - w, 59, 1, 5);
  }

  function person(s, t) {
    const droop = s.energy < 15 ? 8 : s.energy < 30 ? 5 : s.energy < 55 ? 2 : 0;
    const bob = Math.floor(t * (s.typing ? 5 : 1.2)) % 2;
    r('#3d1524', 152, 58, 4, 31); r('#3d1524', 152, 86, 27, 4); r('#3d1524', 164, 90, 3, 11); r('#3d1524', 154, 101, 24, 3);
    r('#2b3a67', 160, 82, 28, 7); r('#2b3a67', 183, 86, 7, 15); r('#fbf4ff', 183, 100, 11, 4);
    r('#3fa58d', 158, 56 + droop / 2, 19, 28 - droop / 2); r('#6fe0c0', 163, 56 + droop / 2, 14, 26 - droop / 2); r('#3fa58d', 158, 54 + droop / 2, 15, 5);
    const x = 161 + droop, y = 34 + droop + (s.typing ? 0 : bob);
    r('#8d5236', x + 5, y + 19, 7, 4);
    r('#b8734c', x + 3, y + 4, 16, 16); r('#b8734c', x + 19, y + 11, 2, 3); r('#8d5236', x + 3, y + 17, 14, 3);
    r('#23121f', x - 1, y - 1, 19, 7); r('#23121f', x - 2, y + 2, 8, 14); r('#23121f', x + 15, y + 2, 4, 4); r('#4b2a44', x + 3, y - 1, 9, 2);
    const shut = s.energy < 30 || Math.floor(t * 2) % 9 === 0;
    r('#23121f', x + 14, y + (shut ? 11 : 9), shut ? 4 : 2, shut ? 1 : 4);
    if (s.energy >= 55) { r('#7a3528', x + 14, y + 16, 4, 1); r('#7a3528', x + 13, y + 15, 1, 1); } else r('#7a3528', x + 14, y + 16, 4, 1);
    r('#ffd84d', x + 5, y + 8, 5, 8); r('#ffd84d', x + 6, y - 3, 3, 11); r('#c99b1e', x + 5, y + 14, 5, 2);
    const a = s.typing ? bob * 2 : 0;
    r('#328874', 167, 66 + droop / 3, 7, 9); r('#328874', 171, 70, 17, 5); r('#b8734c', 188, 69 - a, 7, 4); r('#8d5236', 190, 71 - (s.typing ? 2 - a : 0), 7, 2);
    if (s.energy < 30) [[0, 5], [6, 4], [11, 3]].forEach(([k, n], i) => { const zy = y - 6 - k - (Math.floor(t * 2) % 3), zx = x + 21 + k; r('#fbf4ff', zx, zy, n, 1); r('#fbf4ff', zx + n / 2 - .5, zy + 1, 1, n - 2); r('#fbf4ff', zx, zy + n - 1, n, 1); });
  }

  // s: { late 0..1, energy, pings, typing, books: [level], marks: [bool] }
  function draw(s, t) {
    if (still.matches) t = 1;
    room(s.marks);
    windowView(s.late, t);
    // The room dims as it gets late, while the lamp keeps the desk lit
    c.fillStyle = `rgba(35,11,60,${0.05 + s.late * 0.28})`; c.fillRect(0, 0, 320, 110);
    c.fillStyle = 'rgba(255,216,77,.09)';
    for (let y = 0; y < 21; y++) { c.fillRect(231 - y, 53 + y, 16 + y * 2, 1); c.fillRect(235 - (y >> 1), 53 + y, 8 + (y >> 1) * 2, 1); }
    person(s, t);
    desk(s.books, s, t);
  }
  return { draw };
})();
