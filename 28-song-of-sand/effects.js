// Final sound chain: input -> (hall reverb) -> compressor -> soft limiter -> output.
// The player and the measuring test use exactly this chain.
const CEILING = .93, KNEE = .62;

function curve() {                          // straight up to KNEE, then it approaches CEILING smoothly
  const n = 4097, e = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) * 2 - 1) * 2.5, a = Math.abs(x), y = a < KNEE ? a : KNEE + (CEILING - KNEE) * Math.tanh((a - KNEE) / (CEILING - KNEE));
    e[i] = Math.sign(x) * y;
  }
  return e;
}
function hallResponse(ctx) {
  const n = Math.round(2.2 * ctx.sampleRate), ir = ctx.createBuffer(2, n, ctx.sampleRate);
  let u = 7; const r = () => { u = Math.imul(u ^ u >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return (u >>> 0) / 2147483648 - 1; };
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c); let l = 0;
    for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; l += (.7 * Math.exp(-t * 1.8) + .06) * (r() - l); d[i] = t < .018 ? 0 : l * Math.exp(-t * 3.2) * Math.min(1, (t - .018) / .01); }
  }
  return ir;
}
export function buildChain(ctx) {
  const input = ctx.createGain(), compressor = ctx.createDynamicsCompressor(), hall = ctx.createConvolver(), lowCut = ctx.createBiquadFilter(), hallGain = ctx.createGain(), preGain = ctx.createGain(), limiter = ctx.createWaveShaper();
  const mud = ctx.createBiquadFilter(), clarity = ctx.createBiquadFilter();      // takes the mud out of the low mids and opens the top
  Object.assign(lowCut, { type: 'highpass' }); lowCut.frequency.value = 420; hallGain.gain.value = .24; hall.buffer = hallResponse(ctx);
  compressor.threshold.value = -16; compressor.knee.value = 10; compressor.ratio.value = 2.2; compressor.attack.value = .015; compressor.release.value = .16;
  limiter.curve = curve(); preGain.gain.value = 1 / 2.5;                 // the curve covers the range -2.5..2.5
  mud.type = 'peaking'; mud.frequency.value = 340; mud.Q.value = .8; mud.gain.value = -4; clarity.type = 'highshelf'; clarity.frequency.value = 1900; clarity.gain.value = 3.5;
  input.connect(mud); mud.connect(clarity); clarity.connect(compressor); input.connect(lowCut); lowCut.connect(hall); hall.connect(hallGain); hallGain.connect(compressor); compressor.connect(preGain); preGain.connect(limiter);
  return { input, output: limiter };
}
