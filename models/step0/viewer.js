import '../machine-shapes.js';
import '../d2/depth-surface.js';
import { createObserver } from './observer.js';

const get = id => document.getElementById(id);

export function mountStudy({ parts, view: framing = {}, timeline, canExplode = false, contextLabel }) {
  const canvas = get('model');
  const view = get('view');
  const observer = createObserver(canvas, parts, framing);
  const play = get('play');
  const explode = get('explode');
  const isolate = get('isolate');
  const contextToggle = get('mount-context');
  const title = get('part-title');
  const detail = get('part-detail');
  const initialTitle = title.textContent, initialDetail = detail.textContent;
  const motion = get('motion');
  const slider = get('motion-value');
  const readout = get('motion-readout');
  const state = { value: timeline?.initial ?? timeline?.min ?? 0, angle: 0, selected: -1, exploded: false, isolated: false, context: false };
  let playing = false, visible = false, frame = 0, last = null, drag = null;

  const press = (button, value) => button.setAttribute('aria-pressed', String(value));
  const buttons = parts.map((part, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = part.name;
    button.dataset.part = part.id;
    press(button, false);
    button.addEventListener('click', () => select(index === state.selected ? -1 : index));
    get('parts').append(button);
    return button;
  });

  function select(index) {
    state.selected = index;
    if (index < 0) state.isolated = false;
    const part = parts[index];
    if (part?.context) {
      state.context = true;
      press(contextToggle, true);
    }
    title.textContent = part?.name ?? initialTitle;
    detail.textContent = part?.detail ?? initialDetail;
    isolate.disabled = !part;
    press(isolate, state.isolated);
    buttons.forEach((button, i) => press(button, i === index));
    observer.refresh(state);
  }

  function animate(now) {
    frame = 0;
    if (last !== null) {
      const dt = Math.min(50, now - last);
      if (timeline) {
        const value = Math.min(timeline.max, state.value + dt * (timeline.max - (timeline.min ?? 0)) / timeline.duration);
        setValue(value);
        if (value === timeline.max) {
          setPlaying(false);
          return;
        }
      } else {
        state.angle = (state.angle + dt * .00125) % (Math.PI * 2);
        observer.refresh(state);
      }
    }
    last = now;
    updateAnimation();
  }

  function updateAnimation() {
    if (playing && visible && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      last = null;
    }
  }

  function setPlaying(enabled) {
    playing = enabled;
    play.textContent = timeline ? (enabled ? '동작 일시정지' : '동작 재생') : (enabled ? '회전 일시정지' : '회전 재생');
    press(play, enabled);
    updateAnimation();
  }

  function setValue(value) {
    state.value = value;
    const display = Math.round(value);
    slider.value = String(display);
    const text = timeline.describe(display);
    if (readout.textContent !== text) {
      readout.textContent = text;
      slider.setAttribute('aria-valuetext', text);
    }
    observer.refresh(state);
  }

  explode.hidden = !canExplode;
  if (contextToggle && parts.some(part=>part.context)) {
    contextToggle.hidden = false;
    if(contextLabel) contextToggle.textContent=contextLabel;
    contextToggle.addEventListener('click',()=>{
      state.context = !state.context;
      press(contextToggle,state.context);
      if (!state.context && parts[state.selected]?.context) select(-1);
      else observer.refresh(state);
    });
  }
  if (timeline) {
    motion.hidden = false;
    slider.min = String(timeline.min ?? 0);
    slider.max = String(timeline.max);
    get('motion-label').textContent = timeline.label;
    slider.addEventListener('input', () => {
      setPlaying(false);
      setValue(Number(slider.value));
    });
    play.hidden = !timeline.duration;
    setPlaying(false);
    setValue(state.value);
  }

  play.addEventListener('click', () => {
    if (state.exploded) setExploded(false);
    if (!playing && timeline && state.value === timeline.max) setValue(timeline.min ?? 0);
    setPlaying(!playing);
  });

  function setExploded(enabled) {
    state.exploded = enabled;
    if (enabled) {
      setPlaying(false);
      state.isolated = false;
      press(isolate, false);
    }
    press(explode, enabled);
    observer.refresh(state);
  }

  explode.addEventListener('click', () => setExploded(!state.exploded));
  isolate.addEventListener('click', () => {
    state.isolated = !state.isolated;
    observer.refresh(state);
    press(isolate, state.isolated);
  });

  get('reset').addEventListener('click', () => observer.preset(framing.yaw ?? -.29, framing.pitch ?? .42));
  get('side').addEventListener('click', () => observer.preset(...(framing.side ?? [0, 0])));
  get('top').addEventListener('click', () => observer.preset(0, Math.PI / 2));
  get('zoom-in').addEventListener('click', () => observer.zoom(1.2));
  get('zoom-out').addEventListener('click', () => observer.zoom(1 / 1.2));

  const keys = {
    ArrowLeft: () => observer.turn(-.15, 0), ArrowRight: () => observer.turn(.15, 0),
    ArrowUp: () => observer.turn(0, .12), ArrowDown: () => observer.turn(0, -.12),
    '+': () => observer.zoom(1.2), '=': () => observer.zoom(1.2), '-': () => observer.zoom(1 / 1.2),
  };
  view.addEventListener('keydown', event => {
    const action = keys[event.key];
    if (!action || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    action();
  });

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    observer.turn(dx * .009, dy * .009);
    Object.assign(drag, { x: event.clientX, y: event.clientY, moved: true });
  });
  canvas.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moved) {
      const rect = canvas.getBoundingClientRect();
      const partIndex = observer.pick(event.clientX - rect.left, event.clientY - rect.top);
      if (partIndex >= 0) select(partIndex);
    }
    drag = null;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateAnimation();
  }).observe(view);
  document.addEventListener('visibilitychange', updateAnimation);
  observer.refresh(state);
}

export function showStudyError() {
  document.querySelector('.stage').hidden = true;
  document.querySelector('.inspect').hidden = true;
  get('model-error').hidden = false;
}
