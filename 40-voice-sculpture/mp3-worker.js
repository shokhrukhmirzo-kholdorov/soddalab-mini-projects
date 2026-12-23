// Encoding runs in a thread of its own, so the scene does not freeze
import { encodeMp3 } from './mp3.js';
onmessage = ({ data: { channels, frequency } }) => {
  try { const b = encodeMp3(channels, frequency, { progress: (f) => postMessage({ f }) }); postMessage({ b }, [b.buffer]); }
  catch (e) { postMessage({ error: String(e.message || e) }); }
};
