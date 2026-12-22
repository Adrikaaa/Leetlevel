// Short synthesised sounds, so there are no audio files to load.
const Sound = (() => {
  let ctx = null;
  let on = true;
  const NOTES = {
    pick: [[330, 0.05]], right: [[523, 0.07], [659, 0.09]], wrong: [[196, 0.12], [147, 0.18]],
    solved: [[523, 0.07], [659, 0.07], [784, 0.14]], ping: [[988, 0.06], [1319, 0.08]], dismiss: [[262, 0.04]],
    scroll: [[392, 0.08], [330, 0.08], [262, 0.14]], ignored: [[220, 0.2]], call: [[440, 0.08], [554, 0.14]],
    chai: [[349, 0.08], [440, 0.12]], phone: [[440, 0.06], [220, 0.12]], hint: [[587, 0.06], [494, 0.08]],
    kept: [[392, 0.1], [523, 0.1], [659, 0.1], [784, 0.22]], broken: [[330, 0.14], [277, 0.14], [220, 0.3]],
    won: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.35]], lost: [[262, 0.16], [208, 0.16], [165, 0.35]],
  };
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!ctx && Audio) ctx = new Audio();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }
  function play(name) {
    if (!on || !ctx || !NOTES[name]) return;
    let at = ctx.currentTime;
    for (const [freq, len] of NOTES[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.045, at);
      gain.gain.exponentialRampToValueAtTime(0.0005, at + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + len);
      at += len * 0.85;
    }
  }
  return { unlock, play, toggle: () => (on = !on) };
})();
