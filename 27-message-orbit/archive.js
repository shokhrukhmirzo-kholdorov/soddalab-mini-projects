// Archive capsule: a metal cylinder, the stored messages show in its side window, the front lens glows
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { Assembly, lathe, shell, box, cylinder, tube, place } from './parts.js';
import { KIND } from './materials.js';

export function buildArchive({ mat, colors }) {
  // axis: X, front at -X
  const Y = new Assembly(), r = mulberry32(31), D = Math.PI * 2, B = new THREE.Matrix4().makeRotationZ(Math.PI / 2),
    h = (n, P, a0, a1, s, c) => Y.add(n, lathe(P, a0, a1, s), B, c), G = new THREE.Group();
  h('black', [[0, -.43], [.21, -.43], [.21, .43], [0, .43]], 0, D, 48, [.4, .42, .48]);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const a = i * D / 8, L = [[.235, s * .20], [.245, s * .26], [.245, s * .40], [.20, s * .47]];
    if (s < 0) L.reverse();
    const k = .86 + r() * .14;
    h('white', shell(L, .035), a + .02, a + D / 8 - .02, 5, [k, k, k]);
  }
  for (const x of [-.47, .47]) h(
    'metal', [[.12, x - .03], [.20, x - .02], [.20, x + .02], [.12, x + .03]], 0, D, 48, [.8, .8, .88]
  );
  for (const x of [-.19, .19]) h(
    'metal', [[.20, x - .018], [.252, x - .012], [.252, x + .012], [.20, x + .018]], 0, D, 48, [.75, .77, .85]
  );
  for (let i = 0; i < 6; i++) {
    const a = i * D / 6 + D / 12;
    if (i === 1 || i === 0) continue;
    Y.add(
      'white', box(.34, .05, .17, .012), new THREE.Matrix4().makeRotationX(a).multiply(place(0, .222, 0)), [.9, .9, .95]
    );
    Y.add(
      'ray', box(.22, .012, .02), new THREE.Matrix4().makeRotationX(a + D / 12).multiply(place(0, .222, 0)),
        [KIND.blue, 1.2, r()]
    );
  }
  for (let i = 0; i < 4; i++) Y.add(
    'black', tube([.40, .27, 0], [-.40, .27, 0], .014, 8), new THREE.Matrix4().makeRotationX(i * D / 4 + .2),
      [1.1, 1.1, 1.2]
  );
  G.add(Y.meshes(mat, { ray: false }));
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(.125, 32, 16),
      new THREE.ShaderMaterial(
        {
          vertexShader: 'varying vec3 vN; varying vec3 vE; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vE=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
          fragmentShader: 'varying vec3 vN; varying vec3 vE; void main(){ float f=max(dot(normalize(vN),normalize(vE)),0.); gl_FragColor=vec4(vec3(.16,.55,1.)*(.5+1.8*f*f)+vec3(.6,.8,1.)*pow(f,8.)*1.4,1.); }'
        }
      )
  );
  lens.scale.x = .45;
  lens.position.x = -.47;
  G.add(lens);
  // three messages behind the side window
  const core = colors.map(
    (c, i) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(.046, 24, 16),
          new THREE.ShaderMaterial(
            {
              uniforms: { uR: { value: new THREE.Color(c) } },
              vertexShader: 'varying vec3 vN; varying vec3 vE; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vE=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
              fragmentShader: 'varying vec3 vN; varying vec3 vE; uniform vec3 uR; void main(){ float f=max(dot(normalize(vN),normalize(vE)),0.); gl_FragColor=vec4(uR*(.55+1.1*pow(max(1.-f,0.),2.))+mix(uR,vec3(1.),.6)*pow(f,5.)*.9,1.); }'
            }
          )
      );
      m.position.set((i - 1) * .112, .118, .168);
      G.add(m);
      return m;
    }
  );
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(.256, .256, .36, 24, 1, true, 0, 1.25).rotateZ(Math.PI / 2),
      new THREE.MeshPhysicalMaterial(
        {
          color: 0x9fd4ff, metalness: 0, roughness: .06, transparent: true, opacity: .16, depthWrite: false,
          clearcoat: 1
        }
      )
  );
  glass.rotation.x = -.15;
  glass.renderOrder = 8;
  G.add(glass);
  return {
    G,
    update(within) {
      core.forEach((m, i) => { m.scale.setScalar(Math.max(.001, within[i])); m.visible = within[i] > .01; });
    }
  };
}
