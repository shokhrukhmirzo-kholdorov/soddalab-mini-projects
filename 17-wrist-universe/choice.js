// Choice state: of the visitor or of the demo; when a kind changes, the new material travels as a wave
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { KEY, DEMO, BASE, find, indexOf, total } from './data.js';
import { CHOOSING } from './script.js';
import { putMetal } from './materials.js';

export class Choice {
  constructor(B) { this.B = B; this.manual = {}; this.id = { ...DEMO }; this.oldId = { ...DEMO }; this.g = { casing: 1, dial: 1, strap: 1 }; this.v = 0; this.wasManual = false; }
  select(k, id) { if (this.v > 36.4 && !this.fresh) { this.manual = {}; this.fresh = true; } this.manual[k] = id; }   // the choice at the end of the loop passes to the new watch
  clean() { this.manual = {}; }
  match(k) { return (this.B.manual && this.manual[k]) || DEMO[k]; }
  get current() { return Object.fromEntries(KEY.map((k) => [k, find(k, this.id[k])])); }
  get old() { return Object.fromEntries(KEY.map((k) => [k, find(k, this.oldId[k])])); }
  update(v, dt) {
    this.v = v; if (this.wasManual && !this.B.manual) this.manual = {}; this.wasManual = this.B.manual; if (this.B.manual && this.oldV > 36 && v < 2) { if (!this.fresh) this.manual = {}; this.fresh = false; } this.oldV = v;
    for (const k of KEY) {
      if (dt === 0) { this.id[k] = this.oldId[k] = this.match(k); this.g[k] = 1; continue; }
      const needed = this.match(k), fast = this.id[k] !== needed ? 2.2 : .75; this.g[k] = Math.min(1, this.g[k] + dt * fast);
      if (this.g[k] >= 1 && this.id[k] !== needed) { this.oldId[k] = this.id[k]; this.id[k] = needed; this.g[k] = this.wasShown(k) ? 0 : 1; if (this.g[k] === 1) this.oldId[k] = needed; }
    }
  }
  wasShown(k) { return { casing: this.v > 10.9, dial: this.v > 14, strap: this.v > 21 }[k]; }
  // the choice shown in the panel
  show() {
    const { v, B } = this, o = {};
    for (const k of KEY) o[k] = B.manual && this.manual[k] ? this.manual[k] : v >= CHOOSING[k] && v < 36.4 ? this.match(k) : k === 'casing' ? 'steel' : null;
    return o;
  }
  price() {   // the demo price grows smoothly
    let s = BASE; const v = this.v; for (const k of KEY) s += find(k, DEMO[k]).price * ease(CHOOSING[k], CHOOSING[k] + .9, v) * (1 - ease(36.4, 37, v)); return total(this.show()) === Math.round(s) ? Math.round(s) : s;
  }
  metal() {
    const v = this.v, f = Math.min(1, Math.max(0, (v - 10.9) / 2.9)) * (1 - Math.min(1, Math.max(0, (v - 35.4) / 2))), melt = v < 15.4 ? 1 : .55;
    putMetal(indexOf('casing', this.oldId.casing), indexOf('casing', this.id.casing), f, this.g.casing, melt);
  }
  stone(...u) { const i = indexOf('dial', this.oldId.dial), j = indexOf('dial', this.id.dial), g = this.g.dial; for (const x of u) { x.uI.value = g >= 1 ? j : i; x.uJ.value = j; x.uG.value = g; } }
  strap(u, thread) {
    const i = indexOf('strap', this.oldId.strap), j = indexOf('strap', this.id.strap), g = this.g.strap; u.uI.value = g >= 1 ? j : i; u.uJ.value = j; u.uG.value = g;
    const R = [0xe0b072, 0xb9b4aa, 0xe9e2d2, 0xb9b4aa]; thread.color.set(R[i]).lerp(new THREE.Color(R[j]), g); this.threads = lerp(i === 3 ? 0 : 1, j === 3 ? 0 : 1, g);
  }
}
