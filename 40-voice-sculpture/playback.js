// Playback: only when the viewer presses. The position comes from the audio clock, so the marker moves together with the sound.
let ctx = null, source = null, interval = null, order = 0;
const buf = new WeakMap();

function buffer(z) {
  let b = buf.get(z); if (b) return b;
  b = ctx.createBuffer(z.channels.length, z.channels[0].length, z.hz); z.channels.forEach((k, i) => b.copyToChannel(k, i)); buf.set(z, b); return b;
}
export const sound = {
  async play(z, a, b) {
    sound.stop(); const n = ++order; ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') await ctx.resume(); if (n !== order || !(b > a)) return;
    const m = ctx.createBufferSource(), g = ctx.createGain(); m.buffer = buffer(z); m.connect(g).connect(ctx.destination);
    const t0 = ctx.currentTime + .03; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + .008); m.start(t0, a, b - a);
    source = m; interval = { a, b, t0, g }; m.onended = () => { if (source === m) { source = null; interval = null; } };
  },
  stop() { order++; if (!source) return; const m = source, g = interval.g; source = null; interval = null; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .008); m.stop(ctx.currentTime + .05); },
  pos() { if (!interval) return null; const t = ctx.currentTime - (ctx.outputLatency || 0) - interval.t0; return Math.min(interval.b, interval.a + Math.max(0, t)); },
};
