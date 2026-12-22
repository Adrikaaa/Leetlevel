// Small pixel pictures, drawn from text so there are no image files.
const Sprites = (() => {
  const COLORS = { k: '#230b28', w: '#fbf4ff', o: '#f08a4b', d: '#b85a2b', p: '#ff9db0', m: '#6fe0c0', g: '#3fa58d', y: '#ffd84d', r: '#ff6b6b', b: '#8fd3ff', c: '#4a9fd8', s: '#8b6a92', h: '#5a3a62' };
  const ROWS = {
    cat: ['..o..........o..', '.opo........opo.', '.oppo......oppo.', '.oooooooooooooo.', 'oooodooooooodooo', 'oookkoooooookkoo', 'ooowkoooooowkooo', 'oookkoooooookkoo',
      'oppooowppwoooppo', 'ooooowwkkwwooooo', '.oooowwwwwwoooo.', '..oooowwwwoooo..', '.mmmmmmmmmmmmmm.', '.gmmmmmmmmmmmmg.', '..oowwwwwwwwoo..', '..ww..wwww..ww..'],
    catSad: ['................', '..o..........o..', '.ooo........ooo.', 'oooooooooooooooo', 'oooodooooooodooo', 'ooookoooooookooo', 'oookkoooooookkoo', 'ooooooooooooooob',
      'oooooowppwoooobb', 'ooooowwkkwwooooo', '.oooowkwwkwoooo.', '..oooowwwwoooo..', '.mmmmmmmmmmmmmm.', '.gmmmmmmmmmmmmg.', '..oowwwwwwwwoo..', '..ww..wwww..ww..'],
    flame: ['......r.....', '......rr....', '.....rrr....', '..r..rorr...', '..rr.roor.r.', '.rrorooorrr.', '.roooyoooor.', '.rooyyyooor.', '.royyyyyoor.', '.royywwyyor.', '..ryywwyyr..', '...rrrrrr...'],
    flameOff: ['......s.....', '......ss....', '.....sss....', '..s..shss...', '..ss.shhs.s.', '.sshshhhsss.', '.shhhhhhhhs.', '.shhhhhhhhs.', '.shhhhhhhhs.', '.shhhhhhhhs.', '..shhhhhhs..', '...ssssss...'],
    freeze: ['.....b......', '..b..b..b...', '...b.b.b....', '....bbb.....', '.b...b...b..', '..bbbwbbb...', '.b...b...b..', '....bbb.....', '...b.b.b....', '..b..b..b...', '.....b......', '............'],
    lock: ['...ssss...', '..s....s..', '..s....s..', '.ssssssss.', '.ssssssss.', '.sss..sss.', '.sss..sss.', '.ssssssss.', '.ssssssss.', '..........'],
    check: ['..........', '........k.', '.......kk.', '......kkk.', '.k...kkk..', '.kk.kkk...', '.kkkkk....', '..kkk.....', '...k......', '..........'],
    star: ['....kk....', '....kk....', '...kkkk...', 'kkkkkkkkkk', '.kkkkkkkk.', '..kkkkkk..', '..kkkkkk..', '.kkkkkkkk.', '.kkk..kkk.', '.k......k.'],
  };
  const urls = {};
  function url(name) {
    if (urls[name]) return urls[name];
    const rows = ROWS[name];
    const canvas = document.createElement('canvas');
    canvas.width = rows[0].length;
    canvas.height = rows.length;
    const c = canvas.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((k, x) => { if (COLORS[k]) { c.fillStyle = COLORS[k]; c.fillRect(x, y, 1, 1); } }));
    return (urls[name] = canvas.toDataURL());
  }
  const img = (name, size, alt = '') => `<img class="px" src="${url(name)}" width="${size}" height="${size}" alt="${alt}">`;
  return { img, url };
})();
