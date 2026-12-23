// Page base for the scenes: import map, canvas, loading screen and language, then the scene itself.
// <script src="../shared/page.js" data-scene="./main.js" data-files="panel.js camera.js" data-loading="English|Uzbek" data-title-uz="Uzbek title"></script>
(() => {
  const script = document.currentScript, D = script.dataset, base = new URL('.', script.src), uz = new URLSearchParams(location.search).get('lang') === 'uz';
  const three = 'https://cdn.jsdelivr.net/npm/three@0.170.0/', root = document.documentElement;
  const add = (parent, tag, attrs = {}, text = '') => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; parent.append(e); return e; };
  root.lang = uz ? 'uz' : 'en'; if (uz && D.titleUz) document.title = D.titleUz;
  add(document.head, 'script', { type: 'importmap' }, JSON.stringify({ imports: { three: three + 'build/three.module.js', 'three/addons/': three + 'examples/jsm/' } }));
  // fetch every module at once instead of one level after another
  const scene = new URL(D.scene || './main.js', location.href).href, passes = ['EffectComposer', 'ShaderPass', 'UnrealBloomPass', 'OutputPass', 'Pass', 'MaskPass'].map((n) => `postprocessing/${n}.js`), shaders = ['CopyShader', 'OutputShader', 'LuminosityHighPassShader'].map((n) => `shaders/${n}.js`);
  for (const f of [three + 'build/three.module.js', ...[...passes, ...shaders].map((n) => three + 'examples/jsm/' + n)]) add(document.head, 'link', { rel: 'modulepreload', href: f, crossorigin: '' });
  for (const f of [new URL('engine.js', base).href, new URL('utils.js', base).href, scene, ...(D.files || '').split(' ').filter(Boolean).map((f) => new URL(f, location.href).href)]) add(document.head, 'link', { rel: 'modulepreload', href: f });
  const body = document.body; if (!document.getElementById('stage')) add(body, 'canvas', { id: 'stage' });
  add(body, 'div', { id: 'message', 'aria-live': 'polite' });
  const box = add(body, 'div', { id: 'loading', role: 'status' }), words = (D.loading || 'Preparing the scene…|Sahna tayyorlanmoqda…').split('|'); add(box, 'i'); add(box, 'p', {}, uz ? words[1] || words[0] : words[0]);
  // let the loading screen paint before the heavy work starts
  requestAnimationFrame(() => setTimeout(() => import(scene).catch((e) => {
    if (!window.__error) {   // a file did not load: try again once, then show a message (the engine could not show its own)
      if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') { location.reload(); return; }
      window.__error = String(e && e.message || e); box.className = 'error'; box.textContent = uz ? 'Sahna ochilmadi. Sahifani yangilang.' : 'The scene could not be opened. Please reload the page.'; box.onclick = () => location.reload();
    }
    throw e;
  }), 60));
})();
