// SoddaLab mini projects: starter scene
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0b1220');

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(3, 2, 5);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

// ---------- your scene starts here ----------
scene.add(new THREE.HemisphereLight('#bcd2ff', '#1a1420', 1.2));
const sun = new THREE.DirectionalLight('#fff1dd', 3);
sun.position.set(4, 5, 3);
scene.add(sun);

const shape = new THREE.Mesh(
  new THREE.TorusKnotGeometry(0.8, 0.28, 220, 32),
  new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.3 }),
);
scene.add(shape);

// time: seconds since the page opened
function update(time) {
  shape.rotation.y = time * 0.4;
}
// ---------- your scene ends here ----------

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop((ms) => {
  update(ms / 1000);
  controls.update();
  renderer.render(scene, camera);
});
