import { mountStudy, showStudyError } from './viewer.js';

const loaders = {
  lathe: () => import('./scenes/lathe.js'),
  wrench: () => import('./scenes/wrench.js'),
  screw: () => import('./scenes/screw.js'),
  gears: () => import('./scenes/gears.js'),
  pins: () => import('./scenes/pins.js'),
  cam: () => import('./scenes/cam.js'),
  crank: () => import('./scenes/crank.js'),
  slide: () => import('./scenes/slide.js'),
  'd2-feed': () => import('./parts/d2-feed.js'),
  'd2-belt': () => import('./parts/d2-belt.js'),
};

async function loadScene(key) {
  if (Object.hasOwn(loaders,key)) return (await loaders[key]()).scene;
  if (key?.startsWith('bearing-')) return (await import('./parts/bearings.js')).bearingStudy(key.slice(8));
  if (key?.startsWith('coupling-')) return (await import('./parts/couplings.js')).couplingStudy(key.slice(9));
  if (key?.startsWith('retaining-')) return (await import('./parts/retaining.js')).retainingStudy(key.slice(10));
  throw new Error('Unknown Step 0 scene');
}

try {
  const key = new URLSearchParams(location.search).get('scene');
  const scene = await loadScene(key);
  document.title = scene.title + ' · 3D 설명';
  document.querySelector('h1').textContent = scene.title;
  document.getElementById('study-guide').textContent = scene.guide;
  document.getElementById('model').setAttribute('aria-label', scene.alt);
  document.querySelector('.note').textContent = scene.note;
  mountStudy(scene);
} catch {
  showStudyError();
}
